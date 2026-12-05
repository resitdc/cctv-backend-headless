ENV ?= staging
IMAGE_REGISTRY ?= ghcr.io
IMAGE_REPO ?= resitdc/cctv-backend-headless
IMAGE_TAG ?= latest
PORT ?= 5555

SERVICE_NAME ?= cctv-backend-headless
CONTAINER_NAME ?= $(SERVICE_NAME)
IMAGE_REF := $(IMAGE_REGISTRY)/$(IMAGE_REPO):$(IMAGE_TAG)
APP_DIR := $(CURDIR)
QUADLET_TEMPLATE := $(APP_DIR)/deploy/quadlet/cctv-backend-headless.container.template

ifeq ($(ENV),prod)
	PODMAN_CMD := sudo podman
	SYSTEMCTL_CMD := sudo systemctl
	JOURNALCTL_CMD := sudo journalctl
	QUADLET_DIR := /etc/containers/systemd
	WANTED_BY := multi-user.target
	EXTRA_CONTAINER_OPTS :=
else
	PODMAN_CMD := podman
	SYSTEMCTL_CMD := systemctl --user
	JOURNALCTL_CMD := journalctl --user
	QUADLET_DIR := $(HOME)/.config/containers/systemd
	WANTED_BY := default.target
	EXTRA_CONTAINER_OPTS := UserNS=keep-id:uid=1000,gid=1000
endif

QUADLET_FILE := $(QUADLET_DIR)/$(SERVICE_NAME).container

.PHONY: help ghcr-login install-service uninstall-service pull deploy build deploy-local \
        enrich health status logs restart stop auto-update enable-auto-update prune

help:
	@echo "CCTV Headless Backend - Podman + GHCR Deployment"
	@echo ""
	@echo "Variables (override as needed):"
	@echo "  ENV=$(ENV)                 (staging=rootless systemd --user | prod=rootful sudo systemd)"
	@echo "  IMAGE_TAG=$(IMAGE_TAG)          (latest | v1.0.0 | sha-xxxxxxx)"
	@echo "  PORT=$(PORT)"
	@echo "  IMAGE_REF=$(IMAGE_REF)"
	@echo ""
	@echo "Targets:"
	@echo "  make ghcr-login             Login Podman to ghcr.io (uses GHCR_USER & GHCR_TOKEN)"
	@echo "  make install-service        Render & install Podman Quadlet unit for ENV=$(ENV)"
	@echo "  make deploy                 Pull GHCR image, reload Quadlet, restart & verify health"
	@echo "  make deploy-local           Build locally from Containerfile & restart service"
	@echo "  make build                  Build container image locally ($(IMAGE_REF))"
	@echo "  make pull                   Pull $(IMAGE_REF) from GHCR"
	@echo "  make enrich                 Run coordinate enrichment (jakarta bogor) into ./cache"
	@echo "  make health                 Check http://127.0.0.1:$(PORT)/api/v1/health"
	@echo "  make status                 Show systemd service status"
	@echo "  make logs                   Follow systemd journal logs"
	@echo "  make restart | stop         Restart or stop the service"
	@echo "  make auto-update            Run podman auto-update once (pulls newer GHCR digest)"
	@echo "  make enable-auto-update     Enable systemd podman-auto-update.timer"
	@echo "  make prune                  Remove unused/dangling container images"

ghcr-login:
	@test -n "$(GHCR_USER)" || (echo "Error: set GHCR_USER=<github-username>" && exit 1)
	@test -n "$(GHCR_TOKEN)" || (echo "Error: set GHCR_TOKEN=<github-pat-with-read:packages>" && exit 1)
	@echo "▶ Logging in to $(IMAGE_REGISTRY) as $(GHCR_USER) (ENV=$(ENV))..."
	@printf '%s' "$(GHCR_TOKEN)" | $(PODMAN_CMD) login $(IMAGE_REGISTRY) -u "$(GHCR_USER)" --password-stdin

install-service:
	@echo "▶ Preparing directories & environment for ENV=$(ENV)..."
	@mkdir -p "$(APP_DIR)/cache"
	@if [ ! -f "$(APP_DIR)/.env" ]; then \
		cp "$(APP_DIR)/.env.example" "$(APP_DIR)/.env"; \
		echo "  Created $(APP_DIR)/.env from .env.example — review PORT/CORS_ORIGINS if needed."; \
	fi
ifeq ($(ENV),prod)
	@sudo chown -R 1000:1000 "$(APP_DIR)/cache"
	@sudo mkdir -p "$(QUADLET_DIR)"
	@sed \
		-e "s|__CONTAINER_NAME__|$(CONTAINER_NAME)|g" \
		-e "s|__IMAGE__|$(IMAGE_REF)|g" \
		-e "s|__PORT__|$(PORT)|g" \
		-e "s|__APP_DIR__|$(APP_DIR)|g" \
		-e "s|__EXTRA_CONTAINER_OPTS__|$(EXTRA_CONTAINER_OPTS)|g" \
		-e "s|__WANTED_BY__|$(WANTED_BY)|g" \
		"$(QUADLET_TEMPLATE)" | sudo tee "$(QUADLET_FILE)" > /dev/null
else
	@mkdir -p "$(QUADLET_DIR)"
	@sed \
		-e "s|__CONTAINER_NAME__|$(CONTAINER_NAME)|g" \
		-e "s|__IMAGE__|$(IMAGE_REF)|g" \
		-e "s|__PORT__|$(PORT)|g" \
		-e "s|__APP_DIR__|$(APP_DIR)|g" \
		-e "s|__EXTRA_CONTAINER_OPTS__|$(EXTRA_CONTAINER_OPTS)|g" \
		-e "s|__WANTED_BY__|$(WANTED_BY)|g" \
		"$(QUADLET_TEMPLATE)" > "$(QUADLET_FILE)"
endif
	@echo "▶ Installed Quadlet unit: $(QUADLET_FILE)"
	@$(SYSTEMCTL_CMD) daemon-reload
	@echo "✅ Quadlet installed & systemd reloaded."
ifneq ($(ENV),prod)
	@echo "ℹ️  Tip for rootless boot persistence: run 'sudo loginctl enable-linger $$USER' once on the server."
endif

uninstall-service:
	@$(SYSTEMCTL_CMD) stop $(SERVICE_NAME).service 2>/dev/null || true
ifeq ($(ENV),prod)
	@sudo rm -f "$(QUADLET_FILE)"
else
	@rm -f "$(QUADLET_FILE)"
endif
	@$(SYSTEMCTL_CMD) daemon-reload
	@echo "✅ Removed Quadlet unit $(QUADLET_FILE)."

pull:
	@echo "▶ Pulling $(IMAGE_REF) (ENV=$(ENV))..."
	@$(PODMAN_CMD) pull $(IMAGE_REF)

deploy: pull
	@$(MAKE) install-service ENV=$(ENV) IMAGE_REGISTRY=$(IMAGE_REGISTRY) IMAGE_REPO=$(IMAGE_REPO) IMAGE_TAG=$(IMAGE_TAG) PORT=$(PORT)
	@echo "▶ Restarting $(SERVICE_NAME).service (ENV=$(ENV))..."
	@$(SYSTEMCTL_CMD) restart $(SERVICE_NAME).service
	@$(MAKE) health PORT=$(PORT)
	@echo "✅ Deploy $(ENV) ($(IMAGE_REF)) finished!"

build:
	@echo "▶ Building $(IMAGE_REF) locally from Containerfile (ENV=$(ENV))..."
	@$(PODMAN_CMD) build \
		--format docker \
		-f "$(APP_DIR)/Containerfile" \
		-t "$(IMAGE_REF)" \
		"$(APP_DIR)"

deploy-local: build
	@$(MAKE) install-service ENV=$(ENV) IMAGE_REGISTRY=$(IMAGE_REGISTRY) IMAGE_REPO=$(IMAGE_REPO) IMAGE_TAG=$(IMAGE_TAG) PORT=$(PORT)
	@echo "▶ Restarting $(SERVICE_NAME).service with local image (ENV=$(ENV))..."
	@$(SYSTEMCTL_CMD) restart $(SERVICE_NAME).service
	@$(MAKE) health PORT=$(PORT)
	@echo "✅ Local deploy $(ENV) ($(IMAGE_REF)) finished!"

enrich:
	@echo "▶ Running coordinate enrichment (jakarta bogor) into $(APP_DIR)/cache..."
	@if $(PODMAN_CMD) ps --format '{{.Names}}' | grep -qx "$(CONTAINER_NAME)"; then \
		$(PODMAN_CMD) exec "$(CONTAINER_NAME)" node dist/src/scripts/enrichCoordinates.js jakarta bogor; \
	else \
		$(PODMAN_CMD) run --rm \
			--env-file "$(APP_DIR)/.env" \
			-v "$(APP_DIR)/cache:/app/cache:z" \
			-v "$(APP_DIR)/settings.json:/app/settings.json:ro,z" \
			$(if $(filter prod,$(ENV)),,--userns=keep-id:uid=1000,gid=1000) \
			"$(IMAGE_REF)" \
			node dist/src/scripts/enrichCoordinates.js jakarta bogor; \
	fi

health:
	@echo "▶ Checking health at http://127.0.0.1:$(PORT)/api/v1/health..."
	@for i in 1 2 3 4 5 6 7 8 9 10; do \
		if curl -fsS "http://127.0.0.1:$(PORT)/api/v1/health" >/dev/null 2>&1; then \
			echo ""; \
			curl -fsS "http://127.0.0.1:$(PORT)/api/v1/health"; \
			echo ""; \
			exit 0; \
		fi; \
		sleep 2; \
	done; \
	echo "❌ Healthcheck failed after 20s"; \
	exit 1

status:
	@$(SYSTEMCTL_CMD) status $(SERVICE_NAME).service --no-pager

logs:
	@$(JOURNALCTL_CMD) -u $(SERVICE_NAME).service -f

restart:
	@$(SYSTEMCTL_CMD) restart $(SERVICE_NAME).service

stop:
	@$(SYSTEMCTL_CMD) stop $(SERVICE_NAME).service

auto-update:
	@$(PODMAN_CMD) auto-update

enable-auto-update:
	@$(SYSTEMCTL_CMD) enable --now podman-auto-update.timer

prune:
	@$(PODMAN_CMD) image prune -f
