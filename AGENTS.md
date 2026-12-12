# net_income_calculator

<!-- agent-skills:begin - managed by C:\dev\agent-skills (scripts\apply-policy.ps1); edit policy-block.md there, not here -->
## Agent skills (shared by every agent: Claude Code, Antigravity/Gemini, Codex, Cursor)

Skills use the open SKILL.md format. One personal library is the source of truth; projects hold their own copies.

**Where to look, in this order**
1. This project: `.agents/skills/<name>/SKILL.md` is the canonical copy. `.claude/skills/<name>` is a junction to it so Claude Code sees the same files. Versions are recorded in `.agents/library-lock.json` (library skills) and `skills-lock.json` (skills installed from GitHub with `npx skills`).
2. The personal library: `C:\dev\agent-skills` (GitHub: https://github.com/AniShpiz/agent-skills, private). `INDEX.md` there lists every skill, its scope and source. Search it before writing a new skill or downloading one.
3. Global skills: generic skills from the library are linked into each agent's global skills folder and are available in every project.

**Using a skill**: read its SKILL.md before doing the task it covers. Keep skills generic: project-specific values (brand colors, fonts, tone, naming, conventions) go in project files such as `DESIGN.md` or this file, and the skill reads them from there.

**Adding a library skill to this project**: `powershell -File C:\dev\agent-skills\scripts\add-skill.ps1 -Project <this project> -Skill <name>` - copies it into `.agents/skills`, links `.claude/skills`, records the version. Copy, never link to the library: a project must stay self-contained (cloud sessions, other machines, collaborators).

**Changing a skill**
- Improvement that helps every project: edit it in this project, then save it back: `save-skill.ps1 -Project <this project> -Skill <name> -Force` (review the diff it shows first). Other projects pick it up with `update-skills.ps1 -Project <path> -Apply`.
- Change that only fits this project: edit the project copy and leave it; `update-skills.ps1` detects the local change and never overwrites it.

**New skill** - written here or downloaded from GitHub (`npx skills add <owner/repo> --skill <name>`): keep it in `.agents/skills/<name>/`, then save it to the library: `save-skill.ps1 -Project <this project> -Skill <name> [-Scope global]`. Keep the full skill, assets and data included (storage is not a concern). Never leave a useful skill only inside one project or only in a chat.

**Never** put secrets, tokens or personal data in a skill.

If `C:\dev\agent-skills` is not present (cloud session, another machine), use the project copies; to get more, clone the library repo.
<!-- agent-skills:end -->
