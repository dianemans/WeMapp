# Connector setup: Mobbin, Refero and Inspo
Checked on 5 Oct 2026 against each tool's own docs. The install lines are copied from those docs.

## Mobbin (needs a paid Mobbin plan)
- Plans with MCP: Pro, Team and Enterprise. A free account cannot connect. (docs.mobbin.com/mcp/introduction)
- Server address: https://api.mobbin.com/mcp
- Opening that address in a browser returns 401. That is normal. It needs your Mobbin login.
- Best route, in Mobbin's own words: add the Mobbin connector in Claude on desktop or web. Claude Code and Claude Design then share it.
  In Claude: Customize, then Connectors, then Add, then Browse connectors, then Mobbin. Click Connect. Sign in.
- Claude Code only:

    claude mcp add mobbin --scope user --transport http https://api.mobbin.com/mcp
    claude /mcp

  In the list, pick mobbin, choose Authenticate, and sign in when the browser opens.
- Tools: search_screens, search_flows, search_sections. Use search_flows for sign-up.
- Image links expire after 30 days. Save the screens you need.
- First test: Search Mobbin for onboarding screens from banking apps
- Optional official skills:

    claude plugin marketplace add mobbin/skills
    claude plugin install mobbin@mobbin

## Refero (needs a paid Refero plan)
- Plans: Pro, Team or Lifetime.
- Server address: https://api.refero.design/mcp
- Claude Code:

    claude mcp add --transport http refero https://api.refero.design/mcp --header "Authorization: Bearer <token>"

  If you sign in with OAuth, leave out the --header part and follow the sign-in your client opens.
- It covers sites and apps, styles, screens, flows, images and similar screens.
- Limit: 8,000 MCP tool calls per monthly period for each licensed user.
- Optional skill, in Claude Code:

    /plugin marketplace add referodesign/refero_skill
    /plugin install refero@refero

## Inspo (free, no login)
- 832 sites and 2,320 screens, with a DESIGN.md for each site.
- One line. It finds Claude Code, Cursor, Codex, VS Code, Windsurf, Zed and Claude Desktop, then writes the config. Add --dry-run to see the plan first.

    npx -y inspo-mcp install

- Or point Claude Code at the hosted address yourself:

    claude mcp add --transport http inspo https://inspomcp.dev/api/mcp

- Its tools find whole sites and their pages. Check that a sign-up page was captured for each site you use.

## Check it works
- Ask Claude: "List the Mobbin tools you can use." You should see search_screens, search_flows and search_sections.
- If a tool is missing, run claude /mcp and read the status.
