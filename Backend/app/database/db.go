package database

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"mime"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var (
	DB              *gorm.DB
	StorageClient   *minio.Client
	StorageBucket   string
	LocalStorageDir = "./uploads"
)

// InitLocalStorage ensures the fallback local directory exists.
func InitLocalStorage(dir string) {
	if strings.TrimSpace(dir) == "" {
		dir = "./uploads"
	}
	LocalStorageDir = dir
	_ = os.MkdirAll(LocalStorageDir, 0755)
}

// InitDB opens the database, verifies connectivity, runs automigrations on the
// database models, and sets the package-level DB handle.
func InitDB(dsn string) error {
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		DisableForeignKeyConstraintWhenMigrating: true,
	})
	if err != nil {
		return fmt.Errorf("failed to open database with dsn %q: %w", dsn, err)
	}
	sqlDB, err := db.DB()
	if err != nil {
		return fmt.Errorf("failed to acquire database handle: %w", err)
	}
	pingCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := sqlDB.PingContext(pingCtx); err != nil {
		return fmt.Errorf("failed to ping database: %w", err)
	}
	DB = db

	// Drop legacy unique index on users.email if it exists so optional/empty emails are allowed.
	_ = db.Exec("DROP INDEX IF EXISTS idx_users_email").Error

	Tables := []any{
		&College{},
		&User{},
		&RefreshToken{},
		&Batch{},
		&Student{},
		&Professor{},
		&Schedule{},
		&Courses{},
		&Course_Assignments{},
		&Course_Materials{},
		&HelpingResource{},
		&Submission{},
		&LibraryItem{},
		&Announcement{},
	}

	if err := db.AutoMigrate(Tables...); err != nil {
		return fmt.Errorf("failed to automigrate models: %w", err)
	}
	return nil
}

// InitStorage establishes a connection to Garage (S3 compatible) object storage and ensures the bucket exists.
func InitStorage(endpoint, accessKey, secretKey, region, bucket string, useSSL bool) error {
	if strings.TrimSpace(endpoint) == "" || strings.TrimSpace(accessKey) == "" || strings.TrimSpace(secretKey) == "" || strings.TrimSpace(bucket) == "" {
		return errors.New("garage storage configuration is incomplete")
	}
	client, err := minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(accessKey, secretKey, ""),
		Secure: useSSL,
		Region: region,
	})
	if err != nil {
		return fmt.Errorf("failed to initialize garage storage client: %w", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	exists, err := client.BucketExists(ctx, bucket)
	if err != nil {
		return fmt.Errorf("failed to verify garage bucket %q: %w", bucket, err)
	}
	if !exists {
		err = client.MakeBucket(ctx, bucket, minio.MakeBucketOptions{Region: region})
		if err != nil {
			return fmt.Errorf("failed to create garage bucket %q: %w", bucket, err)
		}
	}

	StorageClient = client
	StorageBucket = bucket
	return nil
}

// SaveObject persists binary object content to Garage S3 or fallback local disk.
func SaveObject(ctx context.Context, fileKey string, data []byte, contentType string) error {
	if StorageClient != nil && StorageBucket != "" {
		if contentType == "" {
			contentType = "application/octet-stream"
		}
		if _, err := StorageClient.PutObject(ctx, StorageBucket, fileKey, bytes.NewReader(data), int64(len(data)), minio.PutObjectOptions{
			ContentType: contentType,
		}); err != nil {
			return fmt.Errorf("failed to upload object %q to garage: %w", fileKey, err)
		}
		return nil
	}

	// Fallback to local storage
	cleanKey := filepath.Clean(fileKey)
	targetPath := filepath.Join(LocalStorageDir, cleanKey)
	if err := os.MkdirAll(filepath.Dir(targetPath), 0755); err != nil {
		return fmt.Errorf("failed to create local upload directory: %w", err)
	}
	if err := os.WriteFile(targetPath, data, 0644); err != nil {
		return fmt.Errorf("failed to write local upload file %q: %w", fileKey, err)
	}
	return nil
}

// ReadObject retrieves an object stream and content type from Garage S3 or fallback local disk.
func ReadObject(ctx context.Context, fileKey string) (io.ReadCloser, string, int64, error) {
	extType := mime.TypeByExtension(filepath.Ext(fileKey))
	if extType == "" {
		extType = "application/octet-stream"
	}

	if StorageClient != nil && StorageBucket != "" {
		obj, err := StorageClient.GetObject(ctx, StorageBucket, fileKey, minio.GetObjectOptions{})
		if err != nil {
			return nil, "", 0, fmt.Errorf("failed to fetch object %q from garage: %w", fileKey, err)
		}
		stat, statErr := obj.Stat()
		if statErr != nil {
			_ = obj.Close()
			return nil, "", 0, fmt.Errorf("failed to stat object %q from garage: %w", fileKey, statErr)
		}
		ct := stat.ContentType
		if ct == "" {
			ct = extType
		}
		return obj, ct, stat.Size, nil
	}

	// Fallback to local storage
	cleanKey := filepath.Clean(fileKey)
	targetPath := filepath.Join(LocalStorageDir, cleanKey)
	file, err := os.Open(targetPath)
	if err != nil {
		return nil, "", 0, fmt.Errorf("failed to open local upload %q: %w", fileKey, err)
	}
	stat, err := file.Stat()
	if err != nil {
		_ = file.Close()
		return nil, "", 0, fmt.Errorf("failed to stat local upload %q: %w", fileKey, err)
	}
	return file, extType, stat.Size(), nil
}
