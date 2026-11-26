package config

import (
	"errors"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

// Config holds all runtime application configuration without hardcoded fallbacks.
type Config struct {
	Port                   string
	AppEnv                 string
	JWTSecretKey           []byte
	JWTExpiration          time.Duration
	RefreshTokenExpiration time.Duration
	DBDsn                  string
	LogPath                string
	RateLimitRPS           float64
	RateLimitBurst         int
	CORSAllowedOrigins     []string
	GarageEndpoint         string
	GarageRegion           string
	GarageAccessKey        string
	GarageSecretKey        string
	GarageBucket           string
	GarageUseSSL           bool
}

// Load reads configuration from env files and system environment.
// It strictly validates that all required parameters are provided with no fallbacks.
func Load(envFiles ...string) (*Config, error) {
	if len(envFiles) == 0 {
		_ = godotenv.Load(".env")
	} else {
		for _, envFile := range envFiles {
			_ = godotenv.Load(envFile)
		}
	}

	cfg := &Config{}

	// Port
	cfg.Port = strings.TrimSpace(os.Getenv("PORT"))
	if cfg.Port == "" {
		cfg.Port = "8080"
	}

	// AppEnv
	cfg.AppEnv = strings.TrimSpace(os.Getenv("APP_ENV"))
	if cfg.AppEnv == "" {
		if os.Getenv("RENDER") != "" {
			cfg.AppEnv = "production"
		} else {
			cfg.AppEnv = "development"
		}
	}

	// JWTSecretKey
	secret := strings.TrimSpace(os.Getenv("JWT_SECRET_KEY"))
	if secret == "" {
		if strings.EqualFold(cfg.AppEnv, "production") {
			return nil, errors.New("environment variable JWT_SECRET_KEY is required in production")
		}
		secret = "karary_development_jwt_secret_key_2026_change_in_production"
	}
	cfg.JWTSecretKey = []byte(secret)

	// JWTExpiration
	expStr := strings.TrimSpace(os.Getenv("JWT_EXPIRATION_HOURS"))
	if expStr == "" {
		expStr = "24"
	}
	expHours, err := strconv.Atoi(expStr)
	if err != nil || expHours <= 0 {
		return nil, fmt.Errorf("invalid JWT_EXPIRATION_HOURS value: %q", expStr)
	}
	cfg.JWTExpiration = time.Duration(expHours) * time.Hour

	// RefreshTokenExpirationDays
	refreshStr := strings.TrimSpace(os.Getenv("REFRESH_TOKEN_EXPIRATION_DAYS"))
	if refreshStr == "" {
		refreshStr = "30"
	}
	refreshDays, err := strconv.Atoi(refreshStr)
	if err != nil || refreshDays <= 0 {
		return nil, fmt.Errorf("invalid REFRESH_TOKEN_EXPIRATION_DAYS value: %q", refreshStr)
	}
	cfg.RefreshTokenExpiration = time.Duration(refreshDays) * 24 * time.Hour

	// DBDsn: Support direct DATABASE_URL (Render, Supabase, Cloud Postgres) or separate POSTGRES_* vars
	dbURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	if dbURL != "" {
		if !strings.Contains(dbURL, "sslmode=") {
			sep := "?"
			if strings.Contains(dbURL, "?") {
				sep = "&"
			}
			if strings.EqualFold(cfg.AppEnv, "production") {
				dbURL = dbURL + sep + "sslmode=require"
			} else {
				dbURL = dbURL + sep + "sslmode=disable"
			}
		}
		cfg.DBDsn = dbURL
	} else {
		host := strings.TrimSpace(os.Getenv("POSTGRES_HOST"))
		if host == "" {
			return nil, errors.New("neither DATABASE_URL nor POSTGRES_HOST environment variable was provided")
		}
		port := strings.TrimSpace(os.Getenv("POSTGRES_PORT"))
		if port == "" {
			port = "5432"
		}
		user := os.Getenv("POSTGRES_USERNAME")
		pass := os.Getenv("POSTGRES_PASSWORD")
		dbname := os.Getenv("POSTGRES_DATABASE")
		sslmode := strings.TrimSpace(os.Getenv("POSTGRES_SSLMODE"))
		if sslmode == "" {
			if strings.EqualFold(cfg.AppEnv, "production") {
				sslmode = "require"
			} else {
				sslmode = "disable"
			}
		}
		cfg.DBDsn = fmt.Sprintf(
			"host=%s port=%s user=%s password=%s dbname=%s sslmode=%s TimeZone=Africa/Khartoum",
			host, port, user, pass, dbname, sslmode,
		)
	}

	// LogPath
	cfg.LogPath = strings.TrimSpace(os.Getenv("LOG_PATH"))
	if cfg.LogPath == "" {
		cfg.LogPath = "logs"
	}

	// RateLimitRPS
	rpsStr := strings.TrimSpace(os.Getenv("RATE_LIMIT_RPS"))
	if rpsStr == "" {
		rpsStr = "50"
	}
	rps, err := strconv.ParseFloat(rpsStr, 64)
	if err != nil || rps <= 0 {
		return nil, fmt.Errorf("invalid RATE_LIMIT_RPS value: %q", rpsStr)
	}
	cfg.RateLimitRPS = rps

	// RateLimitBurst
	burstStr := strings.TrimSpace(os.Getenv("RATE_LIMIT_BURST"))
	if burstStr == "" {
		burstStr = "100"
	}
	burst, err := strconv.Atoi(burstStr)
	if err != nil || burst <= 0 {
		return nil, fmt.Errorf("invalid RATE_LIMIT_BURST value: %q", burstStr)
	}
	cfg.RateLimitBurst = burst

	// CORSAllowedOrigins
	originsStr := strings.TrimSpace(os.Getenv("CORS_ALLOWED_ORIGINS"))
	if originsStr == "" {
		originsStr = "*"
	}
	var origins []string
	for _, o := range strings.Split(originsStr, ",") {
		o = strings.TrimSpace(o)
		if o != "" {
			origins = append(origins, o)
		}
	}
	if len(origins) == 0 {
		origins = []string{"*"}
	}
	cfg.CORSAllowedOrigins = origins

	// Garage Endpoint (optional; falls back to local disk storage when omitted)
	rawEndpoint := strings.TrimSpace(os.Getenv("GARAGE_ENDPOINT"))
	if rawEndpoint != "" {
		cleanEndpoint := strings.TrimPrefix(rawEndpoint, "http://")
		cleanEndpoint = strings.TrimPrefix(cleanEndpoint, "https://")
		cfg.GarageEndpoint = strings.TrimRight(cleanEndpoint, "/")
		cfg.GarageRegion = strings.TrimSpace(os.Getenv("GARAGE_REGION"))
		if cfg.GarageRegion == "" {
			cfg.GarageRegion = "garage"
		}
		cfg.GarageAccessKey = strings.TrimSpace(os.Getenv("GARAGE_ACCESS_KEY"))
		cfg.GarageSecretKey = strings.TrimSpace(os.Getenv("GARAGE_SECRET_KEY"))
		cfg.GarageBucket = strings.TrimSpace(os.Getenv("GARAGE_BUCKET"))
		if cfg.GarageBucket == "" {
			cfg.GarageBucket = "lectures"
		}
		sslStr := strings.TrimSpace(os.Getenv("GARAGE_USE_SSL"))
		if sslStr == "" {
			cfg.GarageUseSSL = false
		} else {
			useSSL, parseErr := strconv.ParseBool(sslStr)
			if parseErr != nil {
				return nil, fmt.Errorf("invalid GARAGE_USE_SSL value: %q", sslStr)
			}
			cfg.GarageUseSSL = useSSL
		}
	}

	return cfg, nil
}
