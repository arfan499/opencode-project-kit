<#
.SYNOPSIS
    Apply the GitHub-side metadata that makes this repository discoverable:
    description, homepage, and topics. Requires an authenticated `gh` CLI.

.DESCRIPTION
    GitHub search ranks on repository name, description, topics, and README text. The README is
    versioned in git; description, homepage, and topics are repository settings and can only be set
    through the API, so they live here.

    Dry run by default. Validate the values, then re-run with -Apply.

.EXAMPLE
    gh auth login
    .\scripts\set-repo-metadata.ps1            # show what would change
    .\scripts\set-repo-metadata.ps1 -Apply     # write it
#>
[CmdletBinding()]
param(
    [string] $Repo = 'arfan499/opencode-project-kit',
    [switch] $Apply
)

$ErrorActionPreference = 'Stop'

$description = 'OpenCode V2 plugin: lean per-project scaffolding plus persistent project memory. Scaffolds opencode.jsonc and AGENTS.md, keeps MCP servers dormant at zero token cost, and gives each project a two-file memory that survives model switches and context compaction.'

$homepage = 'https://github.com/arfan499/opencode-project-kit#readme'

# 20 topics is the GitHub maximum. Ordered most-searched first.
$topics = @(
    'opencode',
    'opencode-plugin',
    'opencode-v2',
    'ai-coding-agent',
    'ai-agent',
    'coding-agent',
    'scaffold',
    'project-template',
    'agents-md',
    'context-engineering',
    'token-optimization',
    'project-memory',
    'session-memory',
    'mcp',
    'model-context-protocol',
    'cli',
    'developer-tools',
    'prompts',
    'typescript',
    'mit-license'
)

if ($description.Length -gt 350) {
    throw "Description is $($description.Length) chars; GitHub allows 350."
}
if ($topics.Count -gt 20) {
    throw "Too many topics ($($topics.Count)); GitHub allows 20."
}

Write-Host "repo:        $Repo"
Write-Host "description: $description"
Write-Host "homepage:    $homepage"
Write-Host "topics:      $($topics.Count) -> $($topics -join ', ')"

if (-not $Apply) {
    Write-Host ''
    Write-Host 'Dry run. Re-run with -Apply to write these to GitHub.' -ForegroundColor Yellow
    Write-Host 'Social preview image cannot be set by the API: upload it at Settings > General > Social preview.'
    return
}

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    throw 'gh CLI not found. Install it, then run: gh auth login'
}

gh auth status *> $null
if ($LASTEXITCODE -ne 0) {
    throw 'gh is not authenticated. Run: gh auth login'
}

gh repo edit $Repo --description $description --homepage $homepage
if ($LASTEXITCODE -ne 0) { throw 'gh repo edit failed (description/homepage).' }

gh repo edit $Repo --add-topic ($topics -join ',')
if ($LASTEXITCODE -ne 0) { throw 'gh repo edit failed (topics).' }

Write-Host ''
Write-Host 'Applied. Verifying:' -ForegroundColor Green
gh repo view $Repo --json name,description,homepageUrl,repositoryTopics |
    ConvertFrom-Json |
    ForEach-Object {
        "description: $($_.description)"
        "homepage:    $($_.homepageUrl)"
        "topics:      $(($_.repositoryTopics.name | Sort-Object) -join ', ')"
    }
