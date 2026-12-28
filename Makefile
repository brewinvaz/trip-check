.DEFAULT_GOAL := help
SERVICE ?= app

help: ## List these commands
	@grep -hE '^[a-z]+:.*## ' Makefile | sed 's/:.*## /	/' | expand -t 9

up: ## Start the app at http://localhost:3500, with its database
	docker compose up --build --detach --wait
	@echo "Open http://localhost:3500. Sign-in codes are in: make logs"

logs: ## Follow the logs
	docker compose logs --follow --tail=100 $(SERVICE)

test: node_modules ## Run the tests
	npm test -- $(ARGS)

check: node_modules ## Types, lint, tests and a build: run before pushing
	npm run typecheck
	npm run lint
	npm test
	npm run build

down: ## Stop everything and keep the database
	docker compose down

node_modules: package-lock.json
	npm ci
	@touch node_modules

.PHONY: help up logs test check down
