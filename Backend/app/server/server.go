package server

import (
	"context"
	"errors"
	"fmt"
	"io"
	"karary/app/config"
	"karary/app/database"
	"karary/app/security"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"sync"
	"time"

	"github.com/rs/cors"
	"golang.org/x/time/rate"
)

// ServerOptions holds configuration for the HTTP server.
type ServerOptions struct {
	RateLimitRPS   float64
	RateLimitBurst int
	AllowedOrigins []string
}

// NewServer builds and returns the HTTP handler with all middleware applied.
func NewServer(opts ServerOptions) http.Handler {
	mux := http.NewServeMux()

	addRoutes(mux)

	var handler http.Handler = mux

	handler = security.RateLimit(rate.Limit(opts.RateLimitRPS), opts.RateLimitBurst)(handler)
	handler = security.SecurityHeaders(handler)
	handler = security.LoggingMiddleware(handler)

	corsOpts := cors.Options{
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"*"},
		AllowCredentials: true,
	}
	hasWildcard := false
	for _, o := range opts.AllowedOrigins {
		if o == "*" {
			hasWildcard = true
			break
		}
	}
	if hasWildcard {
		corsOpts.AllowOriginFunc = func(origin string) bool { return true }
	} else {
		corsOpts.AllowedOrigins = opts.AllowedOrigins
	}
	c := cors.New(corsOpts)
	handler = c.Handler(handler)

	return handler
}

// Run initializes configuration, databases, storage, and the HTTP server,
// then blocks until the context is cancelled (e.g. SIGINT) and performs a
// graceful shutdown. It is the application entry point called from main.
func Run(
	ctx context.Context,
	args []string,
	getenv func(string) string,
	stdin io.Reader,
	stdout, stderr io.Writer,
) error {
	ctx, cancel := signal.NotifyContext(ctx, os.Interrupt)
	defer cancel()

	// Load configuration strictly from system environment with NO fallbacks
	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("configuration error: %w", err)
	}

	// Setup logging to the configured path
	mw, closeLog, err := security.InitLogger(cfg.LogPath, stdout)
	if err != nil {
		return fmt.Errorf("failed to initialize logger: %w", err)
	}
	defer closeLog()
	stdout = mw

	if err := database.InitDB(cfg.DBDsn); err != nil {
		return fmt.Errorf("failed to initialize db at %s: %w", cfg.DBDsn, err)
	}

	security.SecureCookies = strings.EqualFold(cfg.AppEnv, "production")
	security.InitJWT(cfg.JWTSecretKey, cfg.JWTExpiration, cfg.RefreshTokenExpiration)

	// Optional auto-seed on first deployment
	if strings.EqualFold(os.Getenv("AUTO_SEED"), "true") || strings.EqualFold(os.Getenv("AUTO_SEED"), "1") {
		var userCount int64
		_ = database.DB.Model(&database.User{}).Count(&userCount)
		if userCount == 0 {
			fmt.Fprintln(stdout, "AUTO_SEED enabled and database is empty; seeding initial database records...")
			if err := database.Seed(database.DB); err != nil {
				fmt.Fprintf(stderr, "Auto-seed warning: %v\n", err)
			} else {
				fmt.Fprintln(stdout, "Database seeded successfully.")
			}
		}
	}

	// Initialize Garage object storage if configured, or fall back to local disk
	if cfg.GarageEndpoint != "" && cfg.GarageAccessKey != "" && cfg.GarageSecretKey != "" {
		if err := database.InitStorage(
			cfg.GarageEndpoint,
			cfg.GarageAccessKey,
			cfg.GarageSecretKey,
			cfg.GarageRegion,
			cfg.GarageBucket,
			cfg.GarageUseSSL,
		); err != nil {
			fmt.Fprintf(stdout, "Warning: failed to initialize garage storage (%v); falling back to local storage (./uploads)\n", err)
			database.InitLocalStorage("./uploads")
		} else {
			fmt.Fprintf(stdout, "Garage object storage connected successfully at %s (bucket: %s)\n", cfg.GarageEndpoint, cfg.GarageBucket)
		}
	} else {
		database.InitLocalStorage("./uploads")
		fmt.Fprintf(stdout, "Garage object storage not configured; using local disk storage (./uploads)\n")
	}

	// Create server handler using strict configuration
	srv := NewServer(ServerOptions{
		RateLimitRPS:   cfg.RateLimitRPS,
		RateLimitBurst: cfg.RateLimitBurst,
		AllowedOrigins: cfg.CORSAllowedOrigins,
	})

	httpServer := &http.Server{
		Addr:    net.JoinHostPort("", cfg.Port),
		Handler: srv,
	}

	ln, err := net.Listen("tcp", httpServer.Addr)
	if err != nil {
		return fmt.Errorf("failed to listen on %s: %w", httpServer.Addr, err)
	}

	serveErr := make(chan error, 1)
	go func() {
		defer close(serveErr)
		fmt.Fprintf(stdout, "Starting server on port %s (env: %s)\n", cfg.Port, cfg.AppEnv)
		if err := httpServer.Serve(ln); err != nil && !errors.Is(err, http.ErrServerClosed) {
			serveErr <- err
			cancel()
		}
	}()

	var wg sync.WaitGroup
	wg.Add(1)
	go func() {
		defer wg.Done()
		<-ctx.Done()
		shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer shutdownCancel()
		if err := httpServer.Shutdown(shutdownCtx); err != nil {
			fmt.Fprintf(stderr, "error shutting down http server: %s\n", err)
		} else {
			fmt.Fprintf(stdout, "\nServer gracefully stopped")
		}
	}()
	wg.Wait()
	if err := <-serveErr; err != nil {
		return fmt.Errorf("http server failed: %w", err)
	}
	return nil
}
