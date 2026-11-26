# ==============================================================================
# Karary University Portal — Cross-Platform Project Makefile (Linux & Windows)
#
# Targets:
#   make start          (default) Start infra, setup Garage storage, seed DB,
#                       build & verify backend, then start frontend.
#                       Aborts immediately if any component fails to start.
#   make infra-up       Start PostgreSQL, Garage, and Garage WebUI containers
#                       and wait until all services are healthy.
#   make infra-down     Stop and remove project containers.
#   make garage-init    Initialize Garage layout, access key, and bucket.
#   make seed           Migrate & seed PostgreSQL database.
#   make backend        Start only the backend (after infra + storage + seed).
#   make frontend       Install deps if needed and start only the frontend.
#   make clean-ports    Prompt to stop services on project ports (8080, 5173, 5588, 3900, 3909).
#   make test           Run backend integration tests (requires healthy stack).
#   make status         Show container and Garage object storage status.
#   make help           Show this help message.
# ==============================================================================

.PHONY: all start up dev backend frontend infra-up infra-down stop down \
        garage-init storage-init seed frontend-install check-env clean-ports test status help

COMPOSE_FILE := Backend/assets/docker-compose.yml
BACKEND_ENV  := Backend/.env

all: start
up: start
dev: start
stop: infra-down
down: infra-down
storage-init: garage-init

ifeq ($(OS),Windows_NT)
SHELL := cmd.exe

help:
	@echo Karary University Portal targets:
	@echo   make start         - Start infra, init Garage storage, seed DB, run backend + frontend
	@echo   make infra-up      - Start Postgres + Garage containers and wait for healthchecks
	@echo   make infra-down    - Stop containers
	@echo   make garage-init   - Initialize Garage node layout, key, and bucket
	@echo   make seed          - Run database migrations and seed data
	@echo   make backend       - Start backend only (after infra, garage-init, seed)
	@echo   make frontend      - Start frontend only
	@echo   make clean-ports   - Prompt to stop services running on project ports
	@echo   make test          - Run Go backend test suite
	@echo   make status        - Inspect containers and Garage status

check-env:
	@powershell -NoProfile -ExecutionPolicy Bypass -Command "$$ErrorActionPreference='Stop'; if (-not (Test-Path '$(BACKEND_ENV)')) { Write-Error 'Missing $(BACKEND_ENV). Configure it before starting.'; exit 1 }; foreach ($$cmd in @('go','node','npm')) { if (-not (Get-Command $$cmd -ErrorAction SilentlyContinue)) { Write-Error ('Missing required tool: ' + $$cmd); exit 1 } }; if (-not (Get-Command podman -ErrorAction SilentlyContinue) -and -not (Get-Command docker -ErrorAction SilentlyContinue)) { Write-Error 'Missing container runtime: podman or docker is required.'; exit 1 }"

infra-up: check-env
	@powershell -NoProfile -ExecutionPolicy Bypass -Command "$$ErrorActionPreference='Stop'; $$engine = if (Get-Command podman -ErrorAction SilentlyContinue) { 'podman' } else { 'docker' }; & $$engine compose -f '$(COMPOSE_FILE)' up -d; if ($$LASTEXITCODE -ne 0) { exit $$LASTEXITCODE }; foreach ($$c in @('karary-postgres','karary-garage')) { $$ok = $$false; for ($$i=0; $$i -lt 60; $$i++) { $$st = (& $$engine inspect --format '{{.State.Health.Status}}' $$c 2>$$null); if ($$st -eq 'healthy') { $$ok = $$true; break }; Start-Sleep -Seconds 1 }; if (-not $$ok) { Write-Error ($$c + ' failed to become healthy'); & $$engine logs --tail 30 $$c; exit 1 } }; $$ui = (& $$engine inspect --format '{{.State.Running}}' karary-garage-webui 2>$$null); if ($$ui -ne 'true') { Write-Error 'karary-garage-webui is not running'; & $$engine logs --tail 30 karary-garage-webui; exit 1 }; Write-Host 'Infrastructure containers are healthy.'"

infra-down:
	@powershell -NoProfile -ExecutionPolicy Bypass -Command "$$engine = if (Get-Command podman -ErrorAction SilentlyContinue) { 'podman' } elseif (Get-Command docker -ErrorAction SilentlyContinue) { 'docker' } else { Write-Error 'podman or docker is required'; exit 1 }; & $$engine compose -f '$(COMPOSE_FILE)' down; exit $$LASTEXITCODE"

garage-init: infra-up
	@powershell -NoProfile -ExecutionPolicy Bypass -Command "$$ErrorActionPreference='Stop'; $$engine = if (Get-Command podman -ErrorAction SilentlyContinue) { 'podman' } else { 'docker' }; $$envMap = @{}; Get-Content '$(BACKEND_ENV)' | ForEach-Object { $$line = $$_.Trim(); if ($$line -and -not $$line.StartsWith('#') -and $$line.Contains('=')) { $$p = $$line.Split('=', 2); $$envMap[$$p[0].Trim()] = $$p[1].Trim() } }; $$ak = $$envMap['GARAGE_ACCESS_KEY']; $$sk = $$envMap['GARAGE_SECRET_KEY']; $$bkt = $$envMap['GARAGE_BUCKET']; if (-not $$ak -or -not $$sk -or -not $$bkt) { Write-Error 'GARAGE_ACCESS_KEY, GARAGE_SECRET_KEY, and GARAGE_BUCKET must be set in $(BACKEND_ENV)'; exit 1 }; $$statusOut = (& $$engine exec karary-garage /garage -c /etc/garage.toml status); if ($$LASTEXITCODE -ne 0) { exit $$LASTEXITCODE }; $$match = ($$statusOut | Select-String -Pattern '^[0-9a-f]{8,}\s' | Select-Object -First 1); if (-not $$match) { Write-Error 'Could not determine Garage node ID'; exit 1 }; $$nodeId = $$match.Line.Split()[0]; Write-Host ('Garage node ID: ' + $$nodeId); if (($$statusOut | Out-String) -match 'NO ROLE ASSIGNED') { & $$engine exec karary-garage /garage -c /etc/garage.toml layout assign -z dc1 -c 100G $$nodeId; if ($$LASTEXITCODE -ne 0) { exit $$LASTEXITCODE }; & $$engine exec karary-garage /garage -c /etc/garage.toml layout apply --version 1; if ($$LASTEXITCODE -ne 0) { exit $$LASTEXITCODE } }; & $$engine exec karary-garage /garage -c /etc/garage.toml key info $$ak *> $$null; if ($$LASTEXITCODE -ne 0) { & $$engine exec karary-garage /garage -c /etc/garage.toml key import --yes -n karary-backend $$ak $$sk; if ($$LASTEXITCODE -ne 0) { exit $$LASTEXITCODE } }; & $$engine exec karary-garage /garage -c /etc/garage.toml key allow --create-bucket $$ak; if ($$LASTEXITCODE -ne 0) { exit $$LASTEXITCODE }; & $$engine exec karary-garage /garage -c /etc/garage.toml bucket info $$bkt *> $$null; if ($$LASTEXITCODE -ne 0) { & $$engine exec karary-garage /garage -c /etc/garage.toml bucket create $$bkt; if ($$LASTEXITCODE -ne 0) { exit $$LASTEXITCODE } }; & $$engine exec karary-garage /garage -c /etc/garage.toml bucket allow $$bkt --key $$ak --read --write --owner; if ($$LASTEXITCODE -ne 0) { exit $$LASTEXITCODE }; & $$engine exec karary-garage /garage -c /etc/garage.toml bucket info $$bkt | Out-Null; if ($$LASTEXITCODE -ne 0) { exit $$LASTEXITCODE }; Write-Host ('Garage bucket ready: ' + $$bkt)"

seed: infra-up
	cd Backend && go run ./cmd/seed

frontend-install:
	@powershell -NoProfile -ExecutionPolicy Bypass -Command "$$ErrorActionPreference='Stop'; if (-not (Test-Path 'Frontend/node_modules')) { Push-Location Frontend; npm install; if ($$LASTEXITCODE -ne 0) { exit $$LASTEXITCODE }; Pop-Location }"

backend: infra-up garage-init seed
	cd Backend && go run .

frontend: frontend-install
	cd Frontend && npm run dev -- --host

clean-ports:
	@powershell -NoProfile -ExecutionPolicy Bypass -Command "$$ErrorActionPreference='Continue'; $$port='8080'; if (Test-Path '$(BACKEND_ENV)') { Get-Content '$(BACKEND_ENV)' | ForEach-Object { $$line=$$_.Trim(); if ($$line -match '^PORT=(.+)$$') { $$port=$$Matches[1].Trim() } } }; $$ports=@([int]$$port, 5173, 5588, 3900, 3909) | Select-Object -Unique; $$busy=@(); foreach ($$p in $$ports) { if (Get-NetTCPConnection -LocalPort $$p -State Listen -ErrorAction SilentlyContinue) { $$busy += $$p } }; if ($$busy.Count -gt 0) { Write-Host ('Ports currently in use: ' + ($$busy -join ', ')); $$ans = Read-Host 'Stop running services on these ports and restart setup from scratch? [y/N]'; if ($$ans -match '^(y|yes)$$') { $$engine = if (Get-Command podman -ErrorAction SilentlyContinue) { 'podman' } elseif (Get-Command docker -ErrorAction SilentlyContinue) { 'docker' } else { $$null }; if ($$engine) { & $$engine compose -f '$(COMPOSE_FILE)' down 2>$$null }; foreach ($$p in $$ports) { $$pids = Get-NetTCPConnection -LocalPort $$p -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique; foreach ($$procId in $$pids) { if ($$procId -and $$procId -ne 0) { Stop-Process -Id $$procId -Force -ErrorAction SilentlyContinue; Write-Host ('Stopped PID ' + $$procId + ' on port ' + $$p) } } }; Start-Sleep -Seconds 1; Write-Host 'Ports cleaned. Starting fresh setup...' } else { Write-Host 'Skipping port cleanup.' } }"

start: clean-ports infra-up garage-init seed frontend-install
	@powershell -NoProfile -ExecutionPolicy Bypass -Command "$$ErrorActionPreference='Stop'; $$port='8080'; Get-Content '$(BACKEND_ENV)' | ForEach-Object { $$line=$$_.Trim(); if ($$line -match '^PORT=(.+)$$') { $$port=$$Matches[1].Trim() } }; Push-Location Backend; if (-not (Test-Path 'bin')) { New-Item -ItemType Directory -Path 'bin' | Out-Null }; go build -o bin/server.exe .; if ($$LASTEXITCODE -ne 0) { exit $$LASTEXITCODE }; Pop-Location; $$backend = $$null; $$frontend = $$null; try { $$backend = Start-Process -FilePath (Resolve-Path 'Backend/bin/server.exe') -WorkingDirectory (Resolve-Path 'Backend') -NoNewWindow -PassThru; $$healthy = $$false; for ($$i=0; $$i -lt 40; $$i++) { if ($$backend.HasExited) { Write-Error ('Backend exited prematurely with code ' + $$backend.ExitCode); exit 1 }; try { $$resp = Invoke-WebRequest -Uri ('http://127.0.0.1:' + $$port + '/api/health') -UseBasicParsing -TimeoutSec 2; if ($$resp.StatusCode -eq 200) { $$healthy = $$true; break } } catch {}; Start-Sleep -Milliseconds 500 }; if (-not $$healthy) { Write-Error 'Backend failed health check on startup'; exit 1 }; Write-Host ('Backend healthy at http://127.0.0.1:' + $$port); $$frontend = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c','npm run dev -- --host' -WorkingDirectory (Resolve-Path 'Frontend') -NoNewWindow -PassThru; while (-not $$backend.HasExited -and -not $$frontend.HasExited) { Start-Sleep -Seconds 1 }; Write-Error 'A service exited unexpectedly; shutting down.'; exit 1 } finally { if ($$frontend -and -not $$frontend.HasExited) { Stop-Process -Id $$frontend.Id -Force -ErrorAction SilentlyContinue }; if ($$backend -and -not $$backend.HasExited) { Stop-Process -Id $$backend.Id -Force -ErrorAction SilentlyContinue } }"

test: infra-up garage-init seed
	cd Backend && go clean -testcache && go test -count=1 -v ./tests/...

status:
	@powershell -NoProfile -ExecutionPolicy Bypass -Command "$$engine = if (Get-Command podman -ErrorAction SilentlyContinue) { 'podman' } else { 'docker' }; & $$engine ps -a --filter 'name=karary'; & $$engine exec karary-garage /garage -c /etc/garage.toml status; & $$engine exec karary-garage /garage -c /etc/garage.toml bucket list"

else
SHELL := /bin/bash

define DETECT_ENGINE
if command -v podman >/dev/null 2>&1; then \
	ENGINE=podman; \
elif command -v docker >/dev/null 2>&1; then \
	ENGINE=docker; \
else \
	echo "Error: podman or docker is required." >&2; \
	exit 1; \
fi
endef

help:
	@echo "Karary University Portal targets:"
	@echo "  make start         - Start infra, init Garage storage, seed DB, run backend + frontend"
	@echo "  make infra-up      - Start Postgres + Garage containers and wait for healthchecks"
	@echo "  make infra-down    - Stop containers"
	@echo "  make garage-init   - Initialize Garage node layout, key, and bucket"
	@echo "  make seed          - Run database migrations and seed data"
	@echo "  make backend       - Start backend only (after infra, garage-init, seed)"
	@echo "  make frontend      - Start frontend only"
	@echo "  make clean-ports   - Prompt to stop services running on project ports"
	@echo "  make test          - Run Go backend test suite"
	@echo "  make status        - Inspect containers and Garage status"

check-env:
	@test -f "$(BACKEND_ENV)" || { echo "Error: Missing $(BACKEND_ENV). Configure it before starting." >&2; exit 1; }
	@for cmd in go node npm; do \
		command -v "$$cmd" >/dev/null 2>&1 || { echo "Error: Missing required tool: $$cmd" >&2; exit 1; }; \
	done
	@$(DETECT_ENGINE)

infra-up: check-env
	@$(DETECT_ENGINE); \
	$$ENGINE compose -f "$(COMPOSE_FILE)" up -d; \
	for c in karary-postgres karary-garage; do \
		ok=0; \
		for i in $$(seq 1 60); do \
			st=$$($$ENGINE inspect --format '{{.State.Health.Status}}' "$$c" 2>/dev/null || true); \
			if [ "$$st" = "healthy" ]; then ok=1; break; fi; \
			sleep 1; \
		done; \
		if [ "$$ok" -ne 1 ]; then \
			echo "Error: $$c failed to become healthy" >&2; \
			$$ENGINE logs --tail 30 "$$c" >&2 || true; \
			exit 1; \
		fi; \
	done; \
	ui_running=$$($$ENGINE inspect --format '{{.State.Running}}' karary-garage-webui 2>/dev/null || true); \
	if [ "$$ui_running" != "true" ]; then \
		echo "Error: karary-garage-webui is not running" >&2; \
		$$ENGINE logs --tail 30 karary-garage-webui >&2 || true; \
		exit 1; \
	fi; \
	echo "Infrastructure containers are healthy."

infra-down:
	@$(DETECT_ENGINE); \
	$$ENGINE compose -f "$(COMPOSE_FILE)" down

garage-init: infra-up
	@$(DETECT_ENGINE); \
	set -a && . "./$(BACKEND_ENV)" && set +a; \
	if [ -z "$$GARAGE_ACCESS_KEY" ] || [ -z "$$GARAGE_SECRET_KEY" ] || [ -z "$$GARAGE_BUCKET" ]; then \
		echo "Error: GARAGE_ACCESS_KEY, GARAGE_SECRET_KEY, and GARAGE_BUCKET must be set in $(BACKEND_ENV)" >&2; \
		exit 1; \
	fi; \
	status_out=$$($$ENGINE exec karary-garage /garage -c /etc/garage.toml status); \
	node_id=$$(printf '%s\n' "$$status_out" | awk '/HEALTHY NODES/{flag=1;next}/^$$/{flag=0}flag && !/ID/{print $$1; exit}'); \
	if [ -z "$$node_id" ]; then \
		echo "Error: Could not determine Garage node ID" >&2; \
		exit 1; \
	fi; \
	echo "Garage node ID: $$node_id"; \
	if printf '%s\n' "$$status_out" | grep -q "NO ROLE ASSIGNED"; then \
		$$ENGINE exec karary-garage /garage -c /etc/garage.toml layout assign -z dc1 -c 100G "$$node_id"; \
		$$ENGINE exec karary-garage /garage -c /etc/garage.toml layout apply --version 1; \
	fi; \
	if ! $$ENGINE exec karary-garage /garage -c /etc/garage.toml key info "$$GARAGE_ACCESS_KEY" >/dev/null 2>&1; then \
		$$ENGINE exec karary-garage /garage -c /etc/garage.toml key import --yes -n "karary-backend" "$$GARAGE_ACCESS_KEY" "$$GARAGE_SECRET_KEY"; \
	fi; \
	$$ENGINE exec karary-garage /garage -c /etc/garage.toml key allow --create-bucket "$$GARAGE_ACCESS_KEY" >/dev/null; \
	if ! $$ENGINE exec karary-garage /garage -c /etc/garage.toml bucket info "$$GARAGE_BUCKET" >/dev/null 2>&1; then \
		$$ENGINE exec karary-garage /garage -c /etc/garage.toml bucket create "$$GARAGE_BUCKET"; \
	fi; \
	$$ENGINE exec karary-garage /garage -c /etc/garage.toml bucket allow "$$GARAGE_BUCKET" --key "$$GARAGE_ACCESS_KEY" --read --write --owner >/dev/null; \
	$$ENGINE exec karary-garage /garage -c /etc/garage.toml bucket info "$$GARAGE_BUCKET" >/dev/null; \
	echo "Garage bucket ready: $$GARAGE_BUCKET"

seed: infra-up
	cd Backend && go run ./cmd/seed

frontend-install:
	@if [ ! -d Frontend/node_modules ]; then cd Frontend && npm install; fi

backend: infra-up garage-init seed
	cd Backend && go run .

frontend: frontend-install
	cd Frontend && npm run dev -- --host

clean-ports:
	@port="8080"; \
	if [ -f "$(BACKEND_ENV)" ]; then \
		env_port=$$(grep -E '^[[:space:]]*PORT=' "$(BACKEND_ENV)" | tail -n1 | cut -d= -f2- | tr -d '[:space:]"'\'''); \
		[ -n "$$env_port" ] && port="$$env_port"; \
	fi; \
	ports="$$port 5173 5588 3900 3909"; \
	busy=""; \
	port_pids() { \
		p="$$1"; \
		if command -v lsof >/dev/null 2>&1; then \
			lsof -tiTCP:"$$p" -sTCP:LISTEN 2>/dev/null || true; \
		elif command -v fuser >/dev/null 2>&1; then \
			fuser "$$p/tcp" 2>/dev/null | tr -s ' ' '\n' || true; \
		elif command -v ss >/dev/null 2>&1; then \
			ss -lptn "sport = :$$p" 2>/dev/null | grep -oE 'pid=[0-9]+' | cut -d= -f2 | sort -u || true; \
		fi; \
	}; \
	for p in $$ports; do \
		if [ -n "$$(port_pids "$$p")" ]; then \
			busy="$$busy $$p"; \
		fi; \
	done; \
	if [ -n "$$busy" ]; then \
		echo "Ports currently in use:$$busy"; \
		printf "Stop running services on these ports and restart setup from scratch? [y/N]: "; \
		read -r ans || ans=""; \
		case "$$ans" in \
			[yY]|[yY][eE][sS]) \
				if command -v podman >/dev/null 2>&1; then \
					podman compose -f "$(COMPOSE_FILE)" down >/dev/null 2>&1 || true; \
				elif command -v docker >/dev/null 2>&1; then \
					docker compose -f "$(COMPOSE_FILE)" down >/dev/null 2>&1 || true; \
				fi; \
				for p in $$ports; do \
					for pid in $$(port_pids "$$p"); do \
						kill "$$pid" 2>/dev/null || true; \
					done; \
				done; \
				sleep 1; \
				for p in $$ports; do \
					for pid in $$(port_pids "$$p"); do \
						kill -9 "$$pid" 2>/dev/null || true; \
					done; \
				done; \
				echo "Ports cleaned. Starting fresh setup..."; \
				;; \
			*) \
				echo "Skipping port cleanup."; \
				;; \
		esac; \
	fi

start: clean-ports infra-up garage-init seed frontend-install
	@set -e; \
	set -a && . "./$(BACKEND_ENV)" && set +a; \
	PORT="$${PORT:-8080}"; \
	(cd Backend && mkdir -p bin && go build -o bin/server .); \
	BACKEND_PID=""; FRONTEND_PID=""; \
	cleanup() { \
		[ -n "$$FRONTEND_PID" ] && kill "$$FRONTEND_PID" 2>/dev/null || true; \
		[ -n "$$BACKEND_PID" ] && kill "$$BACKEND_PID" 2>/dev/null || true; \
	}; \
	trap cleanup EXIT INT TERM; \
	(cd Backend && ./bin/server) & \
	BACKEND_PID=$$!; \
	healthy=0; \
	for i in $$(seq 1 40); do \
		if ! kill -0 "$$BACKEND_PID" 2>/dev/null; then \
			wait "$$BACKEND_PID" || true; \
			echo "Error: Backend failed to start; aborting." >&2; \
			exit 1; \
		fi; \
		if command -v curl >/dev/null 2>&1; then \
			if curl -fsS "http://127.0.0.1:$$PORT/api/health" >/dev/null 2>&1; then healthy=1; break; fi; \
		elif command -v python3 >/dev/null 2>&1; then \
			if python3 -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:' + '$$PORT' + '/api/health')" >/dev/null 2>&1; then healthy=1; break; fi; \
		fi; \
		sleep 0.5; \
	done; \
	if [ "$$healthy" -ne 1 ]; then \
		echo "Error: Backend did not pass health check on port $$PORT; aborting." >&2; \
		exit 1; \
	fi; \
	echo "Backend healthy at http://127.0.0.1:$$PORT"; \
	(cd Frontend && npm run dev -- --host) & \
	FRONTEND_PID=$$!; \
	while kill -0 "$$BACKEND_PID" 2>/dev/null && kill -0 "$$FRONTEND_PID" 2>/dev/null; do \
		sleep 1; \
	done; \
	echo "Error: A service exited unexpectedly; shutting down." >&2; \
	exit 1

test: infra-up garage-init seed
	cd Backend && go clean -testcache && go test -count=1 -v ./tests/...

status:
	@$(DETECT_ENGINE); \
	$$ENGINE ps -a --filter "name=karary"; \
	$$ENGINE exec karary-garage /garage -c /etc/garage.toml status; \
	$$ENGINE exec karary-garage /garage -c /etc/garage.toml bucket list
endif
