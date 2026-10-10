# Project Architecture Template
#
# Copy this to your project's .claude/skills/project-architecture/SKILL.md
# and customize for your specific project.
#
# Usage:
#   mkdir -p .claude/skills/project-architecture
#   cp ~/Documents/dotfiles/claude/project-architecture-template.md .claude/skills/project-architecture/SKILL.md

---
name: project-architecture
description: Project-specific architectural rules and patterns. Enforces the conventions chosen for this codebase.
---

# Project Architecture

## Stack
<!-- Define your project's tech stack -->
- Framework:
- Language:
- Database:
- ORM:
- Auth:
- Styling:

## Directory Structure
<!-- Document the intended structure and what lives where -->
```
src/
  # Define your layers here
```

## Conventions

### Naming
<!-- e.g. files: kebab-case, components: PascalCase, functions: camelCase -->

### Data Flow
<!-- e.g. Route → Service → Repository → Database -->

### State Management
<!-- e.g. Server state via Server Components, client state via Zustand -->

### Error Handling
<!-- e.g. Domain errors extend AppError, caught at route boundary -->

### Testing Strategy
<!-- e.g. Unit tests for domain, integration tests for services, E2E for critical paths -->

## Boundaries

### What MUST NOT happen
<!-- e.g.
- No direct database imports in components
- No business logic in API routes
- No client-side fetching for data available server-side
-->

### What MUST happen
<!-- e.g.
- All data mutations go through Server Actions
- All external API calls go through lib/clients/
- All database access goes through lib/repositories/
-->

## Patterns in Use
<!-- List the specific patterns this project follows, e.g.
- Repository pattern for all data access
- Service layer for business logic
- DTOs at API boundaries
- Zod schemas for input validation
-->
