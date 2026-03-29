.PHONY: typecheck lint

typecheck:
	@npx tsc --noEmit

lint:
	@npm run lint
