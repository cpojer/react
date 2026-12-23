---
name: fix
description: Use when you have lint errors, formatting issues, or before committing code to ensure it passes CI.
---

# Fix Lint and Formatting

## Instructions

1. Run `pnpm prettier` to fix formatting
2. Run `pnpm linc` to check for remaining lint issues
3. Report any remaining manual fixes needed

## Common Mistakes

- **Running prettier on wrong files** - `pnpm prettier` only formats changed files
- **Ignoring linc errors** - These will fail CI, fix them before committing
