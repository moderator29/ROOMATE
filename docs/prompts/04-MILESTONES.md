Prompt 04: The full build, one milestone at a time. Use after the founder approves the demo and pays.

Replace M6 with the milestone you are on. The milestone list is in docs/BUILD_SPEC.md under "Build order".

```text
Implement milestone M6 from docs/BUILD_SPEC.md, autonomously, following CLAUDE.md.

1. Read the milestone row, every spec section it touches, and docs/TODO.md.
2. Ask me any questions in one list. After I answer, work without stopping.
3. Add the milestone's tasks to docs/TODO.md and keep it updated.
4. Write tests first for anything in packages/sim.
5. Build it on a branch named for the milestone.
6. Check every acceptance check in the milestone row and prove each one: a test, a screenshot or a recording.
7. Run the re-audit from CLAUDE.md section 9 and fix what it finds.
8. Deploy to the staging link.
9. Open a pull request with screenshots, and report: what was built, how each acceptance check was proved, what is a placeholder, and what is next.

If the milestone is too big for one session, finish a clean, working slice of it, mark the rest in docs/TODO.md, and say where to pick up.
```

When a milestone needs Supabase (M20 and later), create the Supabase project first and put its URL and keys in .env when Claude Code asks.
