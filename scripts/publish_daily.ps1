param(
  [string]$StartDate = ([DateTime]::UtcNow.ToString("yyyy-MM-dd")),
  [int]$Days = 1,
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$dataPath = Join-Path $repoRoot 'js\data.js'
$puzzlesDir = Join-Path $repoRoot 'puzzles'

if (-not (Test-Path $puzzlesDir)) {
  [void](New-Item -ItemType Directory -Path $puzzlesDir -Force)
}

# Parse all prompt IDs from PROMPTS array in js/data.js (before THEMED_PACKS)
$dataText = Get-Content -Path $dataPath -Raw -Encoding UTF8
$promptsSection = ($dataText -split 'const THEMED_PACKS\s*=')[0]
$promptsSection = ($promptsSection -split 'const PROMPTS\s*=')[1]

$promptMatches = [regex]::Matches($promptsSection, '\bid:\s*"([^"]+)"')
$allPromptIds = @()
foreach ($m in $promptMatches) {
  if ($allPromptIds -notcontains $m.Groups[1].Value) {
    $allPromptIds += $m.Groups[1].Value
  }
}

if ($allPromptIds.Count -lt 7) {
  throw "Expected at least 7 prompts in js/data.js, found $($allPromptIds.Count)."
}

function Get-SeededHash {
  param([string]$InputStr)
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try {
    $bytes = $sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($InputStr))
    return [System.BitConverter]::ToInt32($bytes, 0)
  } finally {
    $sha.Dispose()
  }
}

function Get-DiveNumber {
  param([DateTime]$TargetUtc)
  $epoch = [DateTime]::SpecifyKind([DateTime]::ParseExact('2026-11-26', 'yyyy-MM-dd', $null), [DateTimeKind]::Utc)
  return [Math]::Max(1, [int][Math]::Round(($TargetUtc - $epoch).TotalDays) + 1)
}

$baseDate = [DateTime]::SpecifyKind([DateTime]::ParseExact($StartDate, 'yyyy-MM-dd', $null), [DateTimeKind]::Utc)
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
$written = 0

for ($offset = 0; $offset -lt $Days; $offset++) {
  $targetDate = $baseDate.AddDays($offset)
  $dateStr = $targetDate.ToString('yyyy-MM-dd')
  $outFile = Join-Path $puzzlesDir "$dateStr.json"

  if ((Test-Path $outFile) -and (-not $Force)) {
    Write-Output "Skipping existing $outFile (pass -Force to overwrite)."
    continue
  }

  # Avoid repeating recent prompts; gracefully relax lookback window (7 -> 1 days) instead of jumping to 0
  $candidates = @($allPromptIds)
  for ($maxLookback = 7; $maxLookback -ge 1; $maxLookback--) {
    $recentUsed = [System.Collections.Generic.HashSet[string]]::new()
    for ($lookback = 1; $lookback -le $maxLookback; $lookback++) {
      $prevStr = $targetDate.AddDays(-$lookback).ToString('yyyy-MM-dd')
      $prevPath = Join-Path $puzzlesDir "$prevStr.json"
      if (Test-Path $prevPath) {
        try {
          $prevJson = Get-Content -Path $prevPath -Raw -Encoding UTF8 | ConvertFrom-Json
          if ($prevJson.promptIds) {
            foreach ($pidItem in $prevJson.promptIds) {
              [void]$recentUsed.Add([string]$pidItem)
            }
          }
        } catch {
          # Ignore malformed lookback files
        }
      }
    }
    $cand = @($allPromptIds | Where-Object { -not $recentUsed.Contains($_) })
    if ($cand.Count -ge 7) {
      $candidates = $cand
      break
    }
  }

  # Deterministic Fisher-Yates shuffle seeded by YYYY-MM-DD
  $rng = [System.Random]::new([int](Get-SeededHash "reelion-daily-$dateStr"))
  $pool = [System.Collections.Generic.List[string]]::new([string[]]$candidates)
  for ($i = $pool.Count - 1; $i -gt 0; $i--) {
    $j = $rng.Next(0, $i + 1)
    $tmp = $pool[$i]
    $pool[$i] = $pool[$j]
    $pool[$j] = $tmp
  }

  $selected = @($pool.GetRange(0, 7))
  $payload = [ordered]@{
    date      = $dateStr
    diveNumber = (Get-DiveNumber $targetDate)
    promptIds = $selected
  }

  $jsonText = ($payload | ConvertTo-Json -Depth 4) + "`n"
  [System.IO.File]::WriteAllText($outFile, $jsonText, $utf8NoBom)
  $written++
  Write-Output "Published $dateStr (Showing #$($payload.diveNumber)): $($selected -join ', ')"
}

Write-Output "Done. Prompt pool=$($allPromptIds.Count), files written=$written."
