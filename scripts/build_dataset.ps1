$ErrorActionPreference = 'Stop'

$outPath = Join-Path (Split-Path -Parent $PSScriptRoot) 'js\dataset_wikidata.js'
$sparqlEndpoint = 'https://query.wikidata.org/sparql'
$wikiApiEndpoint = 'https://en.wikipedia.org/w/api.php'
$wdApiEndpoint = 'https://www.wikidata.org/w/api.php'

$sparqlHeaders = @{
  'Accept'     = 'application/sparql-results+json'
  'User-Agent' = 'REELLIONDatasetBuilder/1.2 (https://github.com/reellion/daily-screening; dataset-builder)'
}
$apiHeaders = @{
  'Accept'     = 'application/json'
  'User-Agent' = 'REELLIONDatasetBuilder/1.2 (https://github.com/reellion/daily-screening; dataset-builder)'
}

# Allowed & excluded Wikidata P31 classes for Wikipedia-sourced candidates (theatrical feature films only)
$allowedFilmP31 = [System.Collections.Generic.HashSet[string]]::new([string[]]@(
  'Q11424',     # film
  'Q202866',    # animated film
  'Q20650540',  # anime film
  'Q24869',     # feature film
  'Q226730',    # silent film
  'Q93204',     # documentary film
  'Q4165246',   # animated feature film
  'Q29168811',  # animated feature film (variant)
  'Q229390',    # 3D film
  'Q2973181'    # stop-motion film
))

$blockedP31 = [System.Collections.Generic.HashSet[string]]::new([string[]]@(
  'Q13406463',  # Wikimedia list article
  'Q4167836',   # Wikimedia category
  'Q11266439',  # Wikimedia template
  'Q19020',     # Academy Award / award
  'Q618779',    # award
  'Q5',         # human
  'Q17297777',  # film trilogy
  'Q24856',     # film series
  'Q196600',    # media franchise
  'Q7889',      # video game
  'Q506240',    # television film
  'Q24862',     # short film
  'Q1261214',   # animated short film
  'Q5398426',   # television series
  'Q21191270',  # television series episode
  'Q1983062',   # anime television series episode
  'Q7725634',   # literary work
  'Q571',       # book
  'Q49084',     # short story
  'Q15416',     # television program
  'Q57733494'   # theme park attraction
))

function Invoke-JsonWithRetry {
  param(
    [string]$Url,
    [hashtable]$Headers,
    [int]$TimeoutSec = 35,
    [int]$DelayMs = 400
  )
  for ($attempt = 1; $attempt -le 4; $attempt++) {
    try {
      Start-Sleep -Milliseconds $DelayMs
      return Invoke-RestMethod -Uri $Url -Headers $Headers -TimeoutSec $TimeoutSec
    } catch {
      if ($attempt -eq 4) { throw }
      $waitMs = 2000 * $attempt
      $msg = $_.Exception.Message
      if ($msg -match '429|Too Many Requests|503') {
        $waitMs = 5000 * $attempt
      }
      if ($_.Exception.Response -and $_.Exception.Response.Headers -and $_.Exception.Response.Headers['Retry-After']) {
        $ra = 0
        if ([int]::TryParse($_.Exception.Response.Headers['Retry-After'], [ref]$ra) -and $ra -gt 0) {
          $waitMs = [Math]::Min(30000, ($ra + 1) * 1000)
        }
      }
      Start-Sleep -Milliseconds $waitMs
    }
  }
}

function Invoke-Sparql {
  param([string]$Query)
  $encoded = [System.Uri]::EscapeDataString($Query)
  $url = "${sparqlEndpoint}?query=${encoded}&format=json"
  $resp = Invoke-JsonWithRetry -Url $url -Headers $sparqlHeaders -TimeoutSec 40
  return $resp.results.bindings
}

function Get-NormTitle {
  param([string]$Title)
  if (-not $Title) { return '' }
  $s = $Title.Normalize([System.Text.NormalizationForm]::FormD)
  $s = [regex]::Replace($s, '\p{IsCombiningDiacriticalMarks}+', '')
  $s = $s.ToLowerInvariant()
  $s = $s -replace '&', ' and '
  $s = $s -replace "['’``]", ''
  $s = $s -replace '[^a-z0-9\s]', ' '
  $s = ($s -replace '\s+', ' ').Trim()
  # Match js/data.js normalizeAnswer() rules so deduplication is 100% consistent
  $s = $s -replace '\bpt\b', 'part'
  $s = $s -replace '\bvol\b', 'volume'
  $s = $s -replace '\bpart\s+ii\b', '2'
  $s = $s -replace '\bii\b', '2'
  $s = $s -replace '\biii\b', '3'
  $s = $s -replace '\biv\b', '4'
  $s = ($s -replace '\s+', ' ').Trim()
  $s = $s -replace '^(the|a|an)\s+', ''
  return $s
}

function Clean-FilmTitle {
  param([string]$Title)
  if (-not $Title) { return '' }
  $t = $Title.Trim()
  # Strip Wikipedia disambiguation suffixes like " (film)", " (2017 film)", " (American film)"
  $t = $t -replace '\s*\((?:(?:\d{4}\s+)?(?:[A-Za-z\-]+\s+){0,3}(?:film|movie|animated film|short film|feature film|documentary|TV film|anime film))\)\s*$', ''
  return $t.Trim()
}

function Test-ValidFilmTitle {
  param([string]$Title)
  if (-not $Title) { return $false }
  if ($Title.Length -lt 2 -or $Title.Length -gt 70) { return $false }
  # Drop raw Wikidata Q-IDs
  if ($Title -match '^Q\d+$') { return $false }
  # Drop non-Latin script titles so players can type them on English keyboards
  if ($Title -match '[^\u0000-\u024F\u2010-\u2027]') { return $false }
  # Drop generic stub or meta/list titles
  if ($Title -match '^\d{4}\s+film$') { return $false }
  if ($Title -match '^(?:film|movie|untitled\b)') { return $false }
  if ($Title -match '^(?:List|Index|Timeline|Glossary|Category|Portal|Template)\s*(?:of\b|:)') { return $false }
  if ($Title -match '\bfilmography$') { return $false }
  if ($Title -match '^Academy Award for\b') { return $false }
  if ($Title -match '\b(?:trilogy|film series|media franchise)\s*$') { return $false }
  return $true
}

function Clean-FilmDescription {
  param([string]$Desc)
  if (-not $Desc) { return '' }
  $d = ($Desc -replace '\s+', ' ').Trim()
  if ($d.Length -lt 16 -or $d.Length -gt 140) { return '' }
  # Drop bare generic stubs like "2014 film", "2023 South Korean sports film", "film by X"
  if ($d -match '^\d{4}(\s+[A-Za-z\-]+){0,4}\s+film\.?$') { return '' }
  if ($d -match '^film\s+by\s+') { return '' }
  if ($d -match '^(?:Wikimedia|short story by|novel by|television series|video game|media franchise)\b') { return '' }
  $d = $d.Substring(0, 1).ToUpper() + $d.Substring(1)
  if (-not $d.EndsWith('.')) { $d += '.' }
  return $d
}

function Test-IsBlockedDescription {
  param([string]$Desc, [switch]$AllowTvFilms)
  if (-not $Desc) { return $false }
  $d = $Desc.Trim()
  if ($d -match '^(?:Wikimedia list article|Wikimedia category|short story by|novel by|television series|video game|media franchise|film trilogy|film series)\b') { return $true }
  $pat = if ($AllowTvFilms) {
    '(?i)\b(?:upcoming|unreleased|short film|animated short|commercial|advertisement|theme park|amusement ride|web series)\b'
  } else {
    '(?i)\b(?:upcoming|unreleased|television film|TV film|TV special|television special|short film|animated short|commercial|advertisement|theme park|amusement ride|web series)\b'
  }
  if ($d -match $pat) { return $true }
  if ($d -match '\b(?:2027|2028|2029|2030)\b.*\bfilm\b') { return $true }
  return $false
}

function Get-WikipediaCategoryTitles {
  param([string[]]$Categories, [int]$MaxPerCategory = 250)
  $titles = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
  foreach ($cat in $Categories) {
    $continueToken = $null
    $catCount = 0
    do {
      $url = "${wikiApiEndpoint}?action=query&list=categorymembers&cmtitle=$([System.Uri]::EscapeDataString($cat))&cmlimit=250&cmnamespace=0&cmtype=page&format=json"
      if ($continueToken) {
        $url += "&cmcontinue=$([System.Uri]::EscapeDataString($continueToken))"
      }
      $resp = Invoke-JsonWithRetry -Url $url -Headers $apiHeaders -TimeoutSec 18 -DelayMs 750
      if ($resp.query -and $resp.query.categorymembers) {
        foreach ($m in $resp.query.categorymembers) {
          if ($m.title) {
            $t = $m.title.Trim()
            if ($t -notmatch '^(?:List|Index|Category|Template|Portal|Academy Award for)\b' -and $t -notmatch '\bfilmography$') {
              [void]$titles.Add($t)
              $catCount++
            }
          }
        }
      }
      $continueToken = if ($catCount -lt $MaxPerCategory -and $resp.continue -and $resp.continue.cmcontinue) { $resp.continue.cmcontinue } else { $null }
    } while ($continueToken)
  }
  return @($titles)
}

function Get-WikipediaPageLinks {
  param([string[]]$Pages, [int]$MaxLinks = 450)
  $titles = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
  foreach ($pg in $Pages) {
    $url = "${wikiApiEndpoint}?action=parse&page=$([System.Uri]::EscapeDataString($pg))&prop=links&format=json"
    $resp = Invoke-JsonWithRetry -Url $url -Headers $apiHeaders -TimeoutSec 18 -DelayMs 750
    if ($resp.parse -and $resp.parse.links) {
      foreach ($lnk in $resp.parse.links) {
        if ($titles.Count -ge $MaxLinks) { break }
        $linkTitle = $lnk.'*'
        if (-not $linkTitle -and $lnk.title) { $linkTitle = $lnk.title }
        $ns = if ($null -ne $lnk.ns) { [int]$lnk.ns } else { 0 }
        if ($ns -eq 0 -and $linkTitle) {
          $t = $linkTitle.Trim()
          if ($t -notmatch '^(?:List|Index|Category|Template|Portal|Academy Award for)\b' -and $t -notmatch '\bfilmography$') {
            [void]$titles.Add($t)
          }
        }
      }
    }
  }
  return @($titles)
}

function Resolve-WikipediaTitlesToRecords {
  param(
    [string[]]$Titles,
    [hashtable]$EntityCache,
    [System.Collections.Generic.HashSet[string]]$ExistingNorms,
    [switch]$AllowTvFilms
  )
  $records = New-Object System.Collections.Generic.List[object]
  if (-not $Titles -or $Titles.Count -eq 0) { return $records }

  # Only query pageprops/wbgetentities for titles not already obtained from Wikidata SPARQL
  $filteredTitles = New-Object System.Collections.Generic.List[string]
  foreach ($rawTitle in $Titles) {
    $cleaned = Clean-FilmTitle $rawTitle
    if (-not (Test-ValidFilmTitle $cleaned)) { continue }
    $norm = Get-NormTitle $cleaned
    if ($norm -and $ExistingNorms -and $ExistingNorms.Contains($norm)) { continue }
    $filteredTitles.Add($rawTitle)
  }
  if ($filteredTitles.Count -eq 0) { return $records }

  $titleToQid = @{}
  for ($i = 0; $i -lt $filteredTitles.Count; $i += 50) {
    $end = [Math]::Min($i + 49, $filteredTitles.Count - 1)
    $batch = $filteredTitles[$i..$end]
    $joined = ($batch | ForEach-Object { $_ }) -join '|'
    $url = "${wikiApiEndpoint}?action=query&prop=pageprops&ppprop=wikibase_item&redirects=1&titles=$([System.Uri]::EscapeDataString($joined))&format=json"
    $resp = Invoke-JsonWithRetry -Url $url -Headers $apiHeaders -TimeoutSec 25 -DelayMs 850
    if ($resp.query -and $resp.query.pages) {
      foreach ($p in $resp.query.pages.PSObject.Properties.Value) {
        if ($p.title -and $p.pageprops -and $p.pageprops.wikibase_item) {
          $titleToQid[$p.title] = $p.pageprops.wikibase_item
        }
      }
    }
  }

  $missingQids = [System.Collections.Generic.HashSet[string]]::new()
  foreach ($qid in $titleToQid.Values) {
    if ($qid -and -not $EntityCache.ContainsKey($qid)) {
      [void]$missingQids.Add($qid)
    }
  }

  $missingList = @($missingQids)
  for ($i = 0; $i -lt $missingList.Count; $i += 50) {
    $end = [Math]::Min($i + 49, $missingList.Count - 1)
    $batch = $missingList[$i..$end]
    $url = "${wdApiEndpoint}?action=wbgetentities&ids=$($batch -join '|')&props=labels|descriptions|aliases|sitelinks|claims&languages=en|mul&format=json"
    $resp = Invoke-JsonWithRetry -Url $url -Headers $apiHeaders -TimeoutSec 18 -DelayMs 750
    if ($resp.entities) {
      foreach ($prop in $resp.entities.PSObject.Properties) {
        $EntityCache[$prop.Name] = $prop.Value
      }
    }
  }

  foreach ($kv in $titleToQid.GetEnumerator()) {
    $wikiTitle = $kv.Key
    $qid = $kv.Value
    $ent = $EntityCache[$qid]
    if (-not $ent) { continue }

    # Verify entity is a film via Wikidata P31 claims
    $p31Ids = @()
    if ($ent.claims -and $ent.claims.P31) {
      foreach ($c in $ent.claims.P31) {
        $id = $c.mainsnak.datavalue.value.id
        if ($id) { $p31Ids += $id }
      }
    }
    $isBlocked = $false
    $isAllowed = $false
    foreach ($id in $p31Ids) {
      if ($AllowTvFilms -and $id -eq 'Q506240') { $isAllowed = $true; continue }
      if ($blockedP31.Contains($id)) { $isBlocked = $true }
      if ($allowedFilmP31.Contains($id)) { $isAllowed = $true }
    }
    if ($isBlocked -or -not $isAllowed) { continue }

    $rawDesc = if ($ent.descriptions -and $ent.descriptions.en -and $ent.descriptions.en.value) { $ent.descriptions.en.value } else { '' }
    if (Test-IsBlockedDescription $rawDesc -AllowTvFilms:$AllowTvFilms) { continue }

    $slCount = 0
    if ($ent.sitelinks) {
      $slCount = @($ent.sitelinks.PSObject.Properties).Count
    }
    if ($slCount -lt 1) { continue }

    $label = ''
    if ($ent.labels -and $ent.labels.en -and $ent.labels.en.value) {
      $label = $ent.labels.en.value
    } elseif ($ent.labels -and $ent.labels.mul -and $ent.labels.mul.value) {
      $label = $ent.labels.mul.value
    } else {
      $label = Clean-FilmTitle $wikiTitle
    }
    $label = Clean-FilmTitle $label
    $labelNorm = Get-NormTitle $label
    $aliasList = New-Object System.Collections.Generic.List[string]
    if ($ent.aliases -and $ent.aliases.en) {
      foreach ($alObj in $ent.aliases.en) {
        $alVal = Clean-FilmTitle ([string]$alObj.value)
        if (-not $alVal -or $alVal.Length -lt 2 -or $alVal.Length -gt 60) { continue }
        if ($alVal -match '[^\u0000-\u024F\u2010-\u2027]') { continue }
        $alNorm = Get-NormTitle $alVal
        if ($alNorm -and $alNorm -ne $labelNorm -and ($aliasList -notcontains $alVal)) {
          $aliasList.Add($alVal)
          if ($aliasList.Count -ge 3) { break }
        }
      }
    }

    $records.Add([pscustomobject]@{
      label     = $label
      sitelinks = [int]$slCount
      desc      = $rawDesc
      aliases   = @($aliasList)
    })
  }
  return $records
}

function Convert-BindingsToRecords {
  param($Bindings, [switch]$AllowTvFilms)
  $records = New-Object System.Collections.Generic.List[object]
  foreach ($b in $Bindings) {
    if (-not $b.label -or -not $b.label.value) { continue }
    $rawDesc = if ($b.desc -and $b.desc.value) { $b.desc.value } else { '' }
    if (Test-IsBlockedDescription $rawDesc -AllowTvFilms:$AllowTvFilms) { continue }
    $sl = 0
    if ($b.sitelinks -and $b.sitelinks.value) {
      $sl = [int]$b.sitelinks.value
    }
    $records.Add([pscustomobject]@{
      label     = Clean-FilmTitle $b.label.value
      sitelinks = $sl
      desc      = $rawDesc
    })
  }
  return $records
}

function Convert-RecordsToScoredList {
  param($Records)
  $byNorm = @{}
  foreach ($r in $Records) {
    $label = if ($r.label) { $r.label.Trim() } else { '' }
    if (-not (Test-ValidFilmTitle $label)) { continue }
    $norm = Get-NormTitle $label
    if (-not $norm) { continue }

    $sitelinks = [int]$r.sitelinks
    $desc = Clean-FilmDescription $r.desc
    $recAliases = New-Object System.Collections.Generic.List[string]
    if ($r.aliases) {
      foreach ($al in $r.aliases) {
        if ($al -and ($recAliases -notcontains $al)) { $recAliases.Add([string]$al) }
      }
    }

    if (-not $byNorm.ContainsKey($norm)) {
      $byNorm[$norm] = [pscustomobject]@{
        label     = $label
        sitelinks = $sitelinks
        desc      = $desc
        aliases   = $recAliases
      }
    } else {
      $existing = $byNorm[$norm]
      foreach ($al in $recAliases) {
        if ($existing.aliases.Count -lt 3 -and ($existing.aliases -notcontains $al)) {
          $existing.aliases.Add($al)
        }
      }
      if ($sitelinks -gt $existing.sitelinks) {
        $bestDesc = if ($desc) { $desc } else { $existing.desc }
        $byNorm[$norm] = [pscustomobject]@{
          label     = $label
          sitelinks = $sitelinks
          desc      = $bestDesc
          aliases   = $existing.aliases
        }
      } elseif (-not $existing.desc -and $desc) {
        $existing.desc = $desc
      }
    }
  }

  $sorted = @($byNorm.Values | Sort-Object -Property @{Expression='sitelinks'; Descending=$true}, @{Expression='label'; Descending=$false})
  $total = $sorted.Count
  if ($total -eq 0) { return ,([object[]]@()) }

  $out = New-Object System.Collections.Generic.List[object]
  for ($i = 0; $i -lt $total; $i++) {
    $item = $sorted[$i]
    $pct = ($i + 0.5) / $total

    # Familiarity percentile -> rarity tier (points + realistic picks)
    # Auto-scored tail is capped at +85 (DIRECTOR'S CUT); +100 is reserved for curated fun-factor gems in curation.js
    if ($pct -le 0.15) {
      $pts = 10
      $picks = [Math]::Min(58000, [Math]::Max(24000, 22000 + $item.sitelinks * 420))
    } elseif ($pct -le 0.35) {
      $pts = 30
      $picks = [Math]::Min(21000, [Math]::Max(8500, 7000 + $item.sitelinks * 210))
    } elseif ($pct -le 0.60) {
      $pts = 60
      $picks = [Math]::Min(6500, [Math]::Max(1400, 1200 + $item.sitelinks * 95))
    } else {
      $pts = 85
      $picks = [Math]::Min(900, [Math]::Max(240, 200 + $item.sitelinks * 22))
    }

    # Preserve descriptions down to +60 so entries promoted to +85 at runtime keep a non-blank fact
    $fact = if ($pts -ge 60) { $item.desc } else { '' }
    if ($item.aliases -and $item.aliases.Count -gt 0) {
      $aliasArr = [string[]]@($item.aliases)
      $out.Add(@([string]$item.label, [int]$pts, [int]$picks, [string]$fact, [int]$item.sitelinks, $aliasArr))
    } else {
      $out.Add(@([string]$item.label, [int]$pts, [int]$picks, [string]$fact, [int]$item.sitelinks))
    }
  }
  return ,($out.ToArray())
}

function Build-FilmQuery {
  param([string]$WhereClause, [int]$Limit = 300)
  return @"
SELECT ?film ?label ?desc ?sitelinks WHERE {
  VALUES ?ftype { wd:Q11424 wd:Q202866 wd:Q20650540 wd:Q24869 }
  ?film wdt:P31 ?ftype .
  $WhereClause
  OPTIONAL { ?film rdfs:label ?enL . FILTER(LANG(?enL) = "en") }
  OPTIONAL { ?film rdfs:label ?mulL . FILTER(LANG(?mulL) = "mul") }
  BIND(COALESCE(?enL, ?mulL) AS ?label)
  FILTER(BOUND(?label))
  OPTIONAL { ?film schema:description ?desc . FILTER(LANG(?desc) = "en") }
  OPTIONAL { ?film wikibase:sitelinks ?sitelinks . }
}
ORDER BY DESC(?sitelinks)
LIMIT $Limit
"@
}

function Build-NotableFilmQuery {
  param([string]$WhereClause, [int]$MinSitelinks = 20, [int]$Limit = 300)
  return @"
SELECT ?film ?label ?desc ?sitelinks WHERE {
  ?film wdt:P31 wd:Q11424 .
  ?film wikibase:sitelinks ?sitelinks . FILTER(?sitelinks >= $MinSitelinks)
  $WhereClause
  OPTIONAL { ?film rdfs:label ?enL . FILTER(LANG(?enL) = "en") }
  OPTIONAL { ?film rdfs:label ?mulL . FILTER(LANG(?mulL) = "mul") }
  BIND(COALESCE(?enL, ?mulL) AS ?label)
  FILTER(BOUND(?label))
  OPTIONAL { ?film schema:description ?desc . FILTER(LANG(?desc) = "en") }
}
ORDER BY DESC(?sitelinks)
LIMIT $Limit
"@
}

$queries = [ordered]@{
  'dir-nolan'          = Build-FilmQuery '?film wdt:P57 wd:Q25191 .' 120
  'dir-spielberg'      = Build-FilmQuery '?film wdt:P57 wd:Q8877 .' 180
  'dir-tarantino'      = Build-FilmQuery '?film wdt:P57 wd:Q3772 .' 120
  'dir-scorsese'       = Build-FilmQuery '?film wdt:P57 wd:Q41148 .' 180
  'dir-hitchcock'      = Build-FilmQuery '?film wdt:P57 wd:Q7374 .' 180
  'dir-miyazaki'       = Build-FilmQuery '?film wdt:P57 wd:Q55400 .' 120
  'dir-wes-anderson'   = Build-FilmQuery '?film wdt:P57 wd:Q223687 .' 120
  'dir-villeneuve'     = Build-FilmQuery '?film wdt:P57 wd:Q459404 .' 120
  'dir-fincher'        = Build-FilmQuery '?film wdt:P57 wd:Q184903 .' 120
  'dir-ridley-scott'   = Build-FilmQuery '?film wdt:P57 wd:Q56005 .' 180
  'dir-tim-burton'     = Build-FilmQuery '?film wdt:P57 wd:Q56008 .' 180
  'dir-james-cameron'  = Build-FilmQuery '?film wdt:P57 wd:Q42574 .' 120
  'osc-best-picture'   = Build-FilmQuery '?film wdt:P166 wd:Q102427 .' 150
  'osc-stephen-king'   = Build-FilmQuery '{ ?film wdt:P144 ?work . ?work wdt:P50 wd:Q39829 . } UNION { ?film wdt:P50 wd:Q39829 . }' 220
  'osc-nyc'            = Build-FilmQuery '?film wdt:P840 wd:Q60 .' 350
  'osc-biopic'         = Build-FilmQuery '?film wdt:P136 wd:Q645928 .' 350
  'osc-musical'        = Build-FilmQuery '?film wdt:P136 wd:Q842256 .' 350
  'gen-space'          = Build-FilmQuery '{ ?film wdt:P840 wd:Q4169 . } UNION { ?film wdt:P840 wd:Q111 . } UNION { ?film wdt:P840 wd:Q405 . } UNION { ?film wdt:P136 wd:Q468478 . }' 280
  'gen-ocean'          = Build-FilmQuery '{ ?film wdt:P840 wd:Q9430 . } UNION { ?film wdt:P840 wd:Q165 . } UNION { ?film wdt:P840 wd:Q97 . } UNION { ?film wdt:P840 wd:Q98 . } UNION { ?film wdt:P921 wd:Q165 . }' 300
  'gen-time-travel'    = Build-FilmQuery '{ ?film wdt:P136 wd:Q182154 . } UNION { ?film wdt:P921 wd:Q182154 . }' 450
  'gen-heist'          = Build-FilmQuery '?film wdt:P136 wd:Q496523 .' 350
  'gen-superhero'      = Build-FilmQuery '?film wdt:P136 wd:Q1535153 .' 350
  'gen-horror'         = Build-FilmQuery '?film wdt:P136 wd:Q200092 .' 400
  'gen-sports'         = Build-FilmQuery '?film wdt:P136 wd:Q1339864 .' 300
  'gen-courtroom'      = Build-FilmQuery '?film wdt:P136 wd:Q17013749 .' 250
  'gen-bond'           = Build-FilmQuery '?film wdt:P179 wd:Q2484680 .' 120
  'gen-videogame'      = Build-FilmQuery '?film wdt:P144 ?vg . ?vg wdt:P31 wd:Q7889 .' 250
  'gen-romcom'         = Build-NotableFilmQuery '?film wdt:P136 wd:Q860626 .' 12 300
  'gen-comedy'         = Build-NotableFilmQuery '?film wdt:P136 wd:Q157443 .' 16 350
  'gen-holiday'        = Build-NotableFilmQuery '?film wdt:P136 wd:Q28026639 .' 6 250
  'gen-coming-of-age'  = Build-NotableFilmQuery '?film wdt:P136 wd:Q212781 .' 8 300
  'gen-zombie'         = Build-NotableFilmQuery '{ ?film wdt:P136 wd:Q2398004 . } UNION { ?film wdt:P136 wd:Q580850 . }' 6 300
  'gen-western'        = Build-NotableFilmQuery '?film wdt:P136 wd:Q172980 .' 10 300
  'gen-war'            = Build-NotableFilmQuery '?film wdt:P136 wd:Q369747 .' 12 300
  'gen-mystery'        = Build-NotableFilmQuery '?film wdt:P136 wd:Q1200678 .' 12 300
  'gen-dystopia'       = Build-NotableFilmQuery '{ ?film wdt:P136 wd:Q1762165 . } UNION { ?film wdt:P136 wd:Q174526 . }' 8 300
  'gen-monster'        = Build-NotableFilmQuery '{ ?film wdt:P136 wd:Q2118815 . } UNION { ?film wdt:P136 wd:Q1194365 . }' 6 300
  'gen-roadtrip'       = Build-NotableFilmQuery '?film wdt:P136 wd:Q628165 .' 8 300
  'gen-spy'            = Build-NotableFilmQuery '?film wdt:P136 wd:Q2297927 .' 10 300
  'fra-star-wars'      = Build-FilmQuery '?film wdt:P179 wd:Q462 .' 80
  'fra-harry-potter'   = Build-FilmQuery '{ ?film wdt:P179 wd:Q216930 . } UNION { ?film wdt:P179 wd:Q28032946 . }' 80
  'fra-mcu'            = Build-FilmQuery '?film wdt:P179 wd:Q642878 .' 100
  'fra-fast-furious'   = Build-FilmQuery '?film wdt:P179 wd:Q1549940 .' 80
  'fra-jurassic'       = Build-FilmQuery '{ ?film wdt:P179 wd:Q210111 . } UNION { ?film wdt:P921 wd:Q430 . }' 180
  'fra-tolkien-fantasy'= Build-NotableFilmQuery '?film wdt:P136 wd:Q157394 . ?film wdt:P136 wd:Q319221 .' 10 260
  'trv-a24'            = Build-FilmQuery '{ ?film wdt:P750 wd:Q16136988 . } UNION { ?film wdt:P272 wd:Q16136988 . }' 250
  'trv-based-on-book'  = Build-NotableFilmQuery '{ ?film wdt:P144 ?book . ?book wdt:P31 wd:Q7725634 . } UNION { ?film wdt:P144 ?book . ?book wdt:P31 wd:Q8261 . }' 14 450
  'trv-twist-ending'   = Build-NotableFilmQuery '?film wdt:P136 wd:Q1342372 .' 999 10
  'ani-pixar'          = Build-FilmQuery '?film wdt:P272 wd:Q127552 .' 120
  'ani-disney'         = Build-FilmQuery '?film wdt:P272 wd:Q1047410 .' 200
  'ani-dreamworks'     = Build-FilmQuery '{ ?film wdt:P272 wd:Q500088 . } UNION { ?film wdt:P272 wd:Q159614 . }' 180
  'ani-tom-hanks'      = Build-FilmQuery '?film wdt:P161 wd:Q2263 .' 200
  'ani-dicaprio'       = Build-FilmQuery '?film wdt:P161 wd:Q38111 .' 180
  'ani-meryl-streep'   = Build-FilmQuery '?film wdt:P161 wd:Q873 .' 200
  'ani-keanu'          = Build-FilmQuery '?film wdt:P161 wd:Q43416 .' 200
  'ani-scarlett'       = Build-FilmQuery '?film wdt:P161 wd:Q34436 .' 200
  'ani-john-williams'  = Build-FilmQuery '?film wdt:P86 wd:Q131285 .' 250
  'star-tom-cruise'    = Build-FilmQuery '?film wdt:P161 wd:Q37079 .' 200
  'star-denzel'        = Build-FilmQuery '?film wdt:P161 wd:Q42101 .' 200
  'star-hans-zimmer'   = Build-FilmQuery '?film wdt:P86 wd:Q76364 .' 250
  'cre-mockumentary'   = Build-NotableFilmQuery '{ ?film wdt:P136 wd:Q472219 . } UNION { ?film wdt:P136 wd:Q185529 . }' 4 280
  'cre-music-band'     = Build-NotableFilmQuery '{ ?film wdt:P136 wd:Q117467246 . } UNION { ?film wdt:P921 wd:Q215380 . }' 8 280
  'cre-one-location'   = Build-NotableFilmQuery '?film wdt:P921 wd:Q999999999 .' 999 5
  'cre-international'  = Build-NotableFilmQuery '{ ?film wdt:P166 wd:Q105304 . } UNION { ?film wdt:P166 wd:Q179808 . }' 10 250
  'cre-ai-robots'      = Build-NotableFilmQuery '{ ?film wdt:P921 wd:Q11660 . } UNION { ?film wdt:P921 wd:Q11012 . }' 6 300
  'cre-prison-escape'  = Build-NotableFilmQuery '?film wdt:P136 wd:Q21401869 .' 4 260
  'cre-train-plane'    = Build-NotableFilmQuery '?film wdt:P921 wd:Q999999999 .' 999 5
  'cre-about-movies'   = Build-NotableFilmQuery '?film wdt:P921 wd:Q11424 .' 10 250
  'cre-stop-motion'    = Build-FilmQuery '{ ?film wdt:P31 wd:Q2973181 . } UNION { ?film wdt:P136 wd:Q3072049 . }' 220
  'cre-neon'           = Build-FilmQuery '{ ?film wdt:P750 wd:Q30607119 . } UNION { ?film wdt:P272 wd:Q30607119 . }' 180
  'cre-time-loop'      = Build-NotableFilmQuery '?film wdt:P921 wd:Q182154 .' 6 220
  'dn-nickelodeon'     = Build-FilmQuery '?film wdt:P272 wd:Q1985371 .' 150
  'dn-dcom'            = Build-NotableFilmQuery '?film wdt:P921 wd:Q999999999 .' 999 5
  'dn-disney-live'     = Build-NotableFilmQuery '?film wdt:P272 wd:Q191224 .' 10 350
  'dn-disney-musical'  = Build-FilmQuery '{ ?film wdt:P272 wd:Q1047410 . ?film wdt:P136 wd:Q842256 . } UNION { ?film wdt:P272 wd:Q1047410 . ?film wdt:P136 wd:Q28968511 . }' 120
  'dn-tv-movies'       = @"
SELECT ?film ?label ?desc ?sitelinks WHERE {
  VALUES ?ftype { wd:Q11424 wd:Q202866 wd:Q24869 wd:Q506240 }
  ?film wdt:P31 ?ftype .
  ?film wdt:P144 ?tv .
  { ?tv wdt:P449 wd:Q178837 . } UNION { ?tv wdt:P449 wd:Q154958 . } UNION { ?tv wdt:P272 wd:Q1985371 . } UNION { ?tv wdt:P272 wd:Q1047410 . }
  OPTIONAL { ?film rdfs:label ?enL . FILTER(LANG(?enL) = "en") }
  OPTIONAL { ?film rdfs:label ?mulL . FILTER(LANG(?mulL) = "mul") }
  BIND(COALESCE(?enL, ?mulL) AS ?label)
  FILTER(BOUND(?label))
  OPTIONAL { ?film schema:description ?desc . FILTER(LANG(?desc) = "en") }
  OPTIONAL { ?film wikibase:sitelinks ?sitelinks . }
}
ORDER BY DESC(?sitelinks)
LIMIT 150
"@
}

# English Wikipedia category augmentation for sparse/editorial categories
$wikiCategories = @{
  'dir-nolan'         = @('Category:Films_directed_by_Christopher_Nolan')
  'dir-spielberg'     = @('Category:Films_directed_by_Steven_Spielberg')
  'dir-tarantino'     = @('Category:Films_directed_by_Quentin_Tarantino')
  'dir-scorsese'      = @('Category:Films_directed_by_Martin_Scorsese')
  'dir-hitchcock'     = @('Category:Films_directed_by_Alfred_Hitchcock')
  'dir-miyazaki'      = @('Category:Films_directed_by_Hayao_Miyazaki')
  'dir-wes-anderson'  = @('Category:Films_directed_by_Wes_Anderson')
  'dir-villeneuve'    = @('Category:Films_directed_by_Denis_Villeneuve')
  'dir-fincher'       = @('Category:Films_directed_by_David_Fincher')
  'dir-ridley-scott'  = @('Category:Films_directed_by_Ridley_Scott')
  'dir-tim-burton'    = @('Category:Films_directed_by_Tim_Burton')
  'dir-james-cameron' = @('Category:Films_directed_by_James_Cameron')
  'osc-best-picture'  = @('Category:Best_Picture_Academy_Award_winners')
  'osc-stephen-king'  = @('Category:Films_based_on_works_by_Stephen_King')
  'gen-time-travel'   = @('Category:2020s_films_about_time_travel', 'Category:2010s_films_about_time_travel', 'Category:2000s_films_about_time_travel', 'Category:1990s_films_about_time_travel', 'Category:1980s_films_about_time_travel', 'Category:Time_loop_films', 'Category:Canadian_films_about_time_travel', 'Category:American_films_about_time_travel', 'Category:British_films_about_time_travel')
  'gen-heist'         = @('Category:Heist_films', 'Category:American_heist_films')
  'gen-courtroom'     = @('Category:Courtroom_films', 'Category:American_legal_drama_films')
  'gen-spy'           = @('Category:Spy_films', 'Category:Spy_comedy_films')
  'gen-mystery'       = @('Category:Whodunit_films', 'Category:Detective_films')
  'gen-bond'           = @('Category:James_Bond_films')
  'gen-videogame'      = @('Category:Live-action_films_based_on_video_games', 'Category:Animated_films_based_on_video_games')
  'gen-space'          = @('Category:Films_set_in_outer_space', 'Category:Space_adventure_films')
  'gen-coming-of-age'  = @('Category:American_coming-of-age_drama_films', 'Category:American_coming-of-age_comedy_films', 'Category:American_high_school_films')
  'gen-zombie'         = @('Category:Zombie_films', 'Category:American_zombie_films', 'Category:Post-apocalyptic_films')
  'gen-dystopia'       = @('Category:Dystopian_films', 'Category:Cyberpunk_films')
  'gen-monster'        = @('Category:Kaiju_films', 'Category:Giant_monster_films')
  'gen-roadtrip'       = @('Category:American_road_movies', 'Category:Road_comedy_films')
  'gen-holiday'        = @('Category:American_Christmas_comedy_films', 'Category:American_Christmas_drama_films')
  'fra-star-wars'      = @('Category:Star_Wars_films')
  'fra-harry-potter'   = @('Category:Harry_Potter_films', 'Category:Fantastic_Beasts_films')
  'fra-mcu'            = @('Category:Marvel_Cinematic_Universe_films')
  'fra-fast-furious'   = @('Category:Fast_&_Furious_films')
  'fra-jurassic'       = @('Category:Dinosaur_films', 'Category:Animated_films_about_dinosaurs')
  'fra-tolkien-fantasy'= @('Category:Sword_and_sorcery_films', 'Category:High_fantasy_films', 'Category:Films_about_dragons')
  'trv-twist-ending'   = @('Category:Psychological_thriller_films')
  'ani-pixar'          = @('Category:Pixar_animated_films')
  'ani-disney'        = @('Category:Walt_Disney_Animation_Studios_films')
  'ani-dreamworks'    = @('Category:DreamWorks_Animation_films')
  'cre-mockumentary'  = @('Category:Mockumentary_films', 'Category:Found_footage_films', 'Category:Canadian_mockumentary_films')
  'cre-music-band'    = @('Category:Films_about_rock_music', 'Category:Films_about_fictional_bands', 'Category:Musical_comedy-drama_films')
  'cre-one-location'  = @('Category:Films_set_in_one_location')
  'cre-stop-motion'   = @('Category:Stop-motion_animated_films', 'Category:Clay_animation_films')
  'cre-prison-escape' = @('Category:Prison_escape_films', 'Category:Prison_films')
  'cre-train-plane'   = @('Category:Films_set_on_trains', 'Category:Films_set_on_airplanes')
  'cre-about-movies'  = @('Category:Films_about_filmmaking')
  'cre-ai-robots'     = @('Category:Films_about_artificial_intelligence', 'Category:Films_about_robots')
  'cre-time-loop'     = @('Category:Time_loop_films')
  'cre-international' = @('Category:Best_International_Feature_Film_Academy_Award_winners', "Category:Palme_d'Or_winners")
  'dn-nickelodeon'    = @('Category:Nickelodeon_Movies_films')
  'dn-dcom'           = @('Category:Disney_Channel_Original_Movies')
  'dn-disney-live'    = @('Category:Walt_Disney_Pictures_films')
}

$wikiPages = @{
  'trv-a24'        = @('List_of_A24_films')
  'fra-star-wars'  = @('List_of_Star_Wars_films')
  'cre-neon'       = @('List_of_Neon_films')
  'dn-nickelodeon' = @('List_of_Nickelodeon_Movies_productions')
  'dn-dcom'        = @('List_of_Disney_Channel_original_films')
}

$allowTvKeys = [System.Collections.Generic.HashSet[string]]::new([string[]]@('dn-dcom', 'dn-tv-movies'))

$entityCache = @{}
$expansion = [ordered]@{}
$grandTotal = 0

foreach ($key in $queries.Keys) {
  Write-Output "Aggregating $key..."
  $combined = New-Object System.Collections.Generic.List[object]

  $allowTv = $allowTvKeys.Contains($key)
  $wdNorms = [System.Collections.Generic.HashSet[string]]::new()
  try {
    $bindings = Invoke-Sparql -Query $queries[$key]
    $wdRecords = Convert-BindingsToRecords -Bindings $bindings -AllowTvFilms:$allowTv
    foreach ($rec in $wdRecords) {
      $combined.Add($rec)
      $n = Get-NormTitle $rec.label
      if ($n) { [void]$wdNorms.Add($n) }
    }
  } catch {
    Write-Warning "Wikidata SPARQL failed for $key : $($_.Exception.Message)"
    $wdRecords = @()
  }

  $wikiCount = 0
  if ($wikiCategories.ContainsKey($key)) {
    try {
      $wikiTitles = Get-WikipediaCategoryTitles -Categories $wikiCategories[$key]
      $wikiRecords = Resolve-WikipediaTitlesToRecords -Titles $wikiTitles -EntityCache $entityCache -ExistingNorms $wdNorms -AllowTvFilms:$allowTv
      $wikiCount += $wikiRecords.Count
      foreach ($rec in $wikiRecords) {
        $combined.Add($rec)
        $rn = Get-NormTitle $rec.label
        if ($rn) { [void]$wdNorms.Add($rn) }
      }
    } catch {
      Write-Warning "Wikipedia category fetch failed for $key : $($_.Exception.Message)"
    }
  }

  if ($wikiPages.ContainsKey($key)) {
    try {
      $pageTitles = Get-WikipediaPageLinks -Pages $wikiPages[$key]
      $pageRecords = Resolve-WikipediaTitlesToRecords -Titles $pageTitles -EntityCache $entityCache -ExistingNorms $wdNorms -AllowTvFilms:$allowTv
      $wikiCount += $pageRecords.Count
      foreach ($rec in $pageRecords) { $combined.Add($rec) }
    } catch {
      Write-Warning "Wikipedia page link fetch failed for $key : $($_.Exception.Message)"
    }
  }

  $list = Convert-RecordsToScoredList -Records $combined
  $expansion[$key] = $list
  $grandTotal += $list.Count
  Write-Output ("  -> {0} unique films (wikidata={1}, wikipedia={2})" -f $list.Count, $wdRecords.Count, $wikiCount)
}

# Per-decade notable feature films (sitelinks >= 15) + broader title-pattern pool (sitelinks >= 20)
$decadeRanges = [ordered]@{
  'dec-1980s' = @('1980-01-01', '1990-01-01', 12)
  'dec-1990s' = @('1990-01-01', '2000-01-01', 12)
  'dec-2000s' = @('2000-01-01', '2010-01-01', 14)
  'dec-2010s' = @('2010-01-01', '2020-01-01', 14)
  'dec-2020s' = @('2020-01-01', '2027-01-01', 6)
}

$allPoolRecords = New-Object System.Collections.Generic.List[object]
foreach ($dKey in $decadeRanges.Keys) {
  $spec = $decadeRanges[$dKey]
  Write-Output "Querying Wikidata $dKey ($($spec[0])..$($spec[1]), sitelinks >= $($spec[2]))..."
  $decQuery = @"
SELECT ?film ?label ?desc ?sitelinks WHERE {
  ?film wdt:P31 wd:Q11424 .
  ?film wikibase:sitelinks ?sitelinks . FILTER(?sitelinks >= $($spec[2]))
  ?film wdt:P577 ?pub .
  FILTER(?pub >= "$($spec[0])T00:00:00Z"^^xsd:dateTime && ?pub < "$($spec[1])T00:00:00Z"^^xsd:dateTime)
  OPTIONAL { ?film rdfs:label ?enL . FILTER(LANG(?enL) = "en") }
  OPTIONAL { ?film rdfs:label ?mulL . FILTER(LANG(?mulL) = "mul") }
  BIND(COALESCE(?enL, ?mulL) AS ?label)
  FILTER(BOUND(?label))
  OPTIONAL { ?film schema:description ?desc . FILTER(LANG(?desc) = "en") }
}
ORDER BY DESC(?sitelinks)
LIMIT 2000
"@
  $decRecs = @()
  try {
    $decBindings = Invoke-Sparql -Query $decQuery
    $decRecs = Convert-BindingsToRecords -Bindings $decBindings
  } catch {
    Write-Warning "Decade query failed for $dKey : $($_.Exception.Message)"
  }
  $scoredDec = Convert-RecordsToScoredList -Records $decRecs
  $expansion[$dKey] = $scoredDec
  $grandTotal += $scoredDec.Count
  foreach ($r in $decRecs) { $allPoolRecords.Add($r) }
  Write-Output ("  -> {0} unique films in $dKey" -f $scoredDec.Count)
}

Write-Output "Querying Wikidata notable feature films (sitelinks >= 20) for title-pattern prompts..."
$topQuery = @"
SELECT ?film ?label ?desc ?sitelinks WHERE {
  ?film wdt:P31 wd:Q11424 .
  ?film wikibase:sitelinks ?sitelinks . FILTER(?sitelinks >= 20)
  OPTIONAL { ?film rdfs:label ?enL . FILTER(LANG(?enL) = "en") }
  OPTIONAL { ?film rdfs:label ?mulL . FILTER(LANG(?mulL) = "mul") }
  BIND(COALESCE(?enL, ?mulL) AS ?label)
  FILTER(BOUND(?label))
  OPTIONAL { ?film schema:description ?desc . FILTER(LANG(?desc) = "en") }
}
ORDER BY DESC(?sitelinks)
LIMIT 6000
"@
$topBindings = @()
try {
  $topBindings = Invoke-Sparql -Query $topQuery
  foreach ($r in (Convert-BindingsToRecords -Bindings $topBindings)) {
    $allPoolRecords.Add($r)
  }
} catch {
  Write-Warning "Title-pattern broad query failed: $($_.Exception.Message)"
}

$colorRegex = '(?i)\b(red|blue|green|black|white|yellow|pink|purple|orange|gold|golden|silver|crimson|scarlet|violet|amber|gray|grey|brown|emerald|indigo|azure)\b'
$numberRegex = '(?i)(?:^|\s)(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)(?:\s|$)'
$oneWordRegex = '^[A-Za-z0-9\-\.\!'':]+$'
$animalRegex = '(?i)\b(lion|jaws|shark|wolf|wolves|panther|lamb|lambs|dog|dogs|cat|cats|tiger|dragon|bear|bears|bird|mockingbird|eagle|hawk|falcon|fox|horse|horses|stallion|mustang|monkey|ape|apes|bat|spider|ant|ants|bee|bees|fly|beetle|duck|chicken|rat|rats|mouse|mice|pig|pigs|cow|bull|goat|sheep|whale|dolphin|fish|octopus|snake|snakes|crocodile|alligator|frog|turtle|owl|crow|raven|swan|lobster|crab|panda|gorilla|elephant|deer|stag|coyote|jaguar|leopard|cheetah|badger|hedgehog|rabbit|hare|squirrel|beaver|goose|duckling|penguin|seahorse|flamingo|butterfly|moth|scorpion|tarantula|dino|dinosaur)\b'
$cityRegex = '(?i)\b(new york|los angeles|chicago|seattle|las vegas|miami|boston|san francisco|hollywood|nashville|philadelphia|atlanta|detroit|dallas|houston|new orleans|austin|denver|paris|london|tokyo|rome|venice|bruges|berlin|vienna|prague|amsterdam|dublin|munich|moscow|cairo|casablanca|rio|madagascar|vietnam|america|mexico|france|italy|spain|japan|china|india|ireland|scotland|england|britain|germany|russia|brazil|canada|australia|korea|texas|california|alabama|florida|nevada|fargo|brooklyn|manhattan|bronx|queens|versailles|barcelona|madrid|lisbon|athens|istanbul|bangkok|seoul|shanghai|hong kong|taipei|kyoto|osaka)\b'

$colorRecords = New-Object System.Collections.Generic.List[object]
$numberRecords = New-Object System.Collections.Generic.List[object]
$oneWordRecords = New-Object System.Collections.Generic.List[object]
$animalRecords = New-Object System.Collections.Generic.List[object]
$cityRecords = New-Object System.Collections.Generic.List[object]

foreach ($rec in $allPoolRecords) {
  $lbl = $rec.label
  if (-not $lbl) { continue }
  if ($lbl -match $colorRegex) { $colorRecords.Add($rec) }
  if ($lbl -match $numberRegex) { $numberRecords.Add($rec) }
  if ($lbl -notmatch '\s' -and $lbl -match $oneWordRegex -and $lbl.Length -ge 2 -and $lbl.Length -le 22) {
    $oneWordRecords.Add($rec)
  }
  if ($lbl -match $animalRegex) { $animalRecords.Add($rec) }
  if ($lbl -match $cityRegex) { $cityRecords.Add($rec) }
}

$expansion['osc-color-title'] = Convert-RecordsToScoredList -Records $colorRecords
$expansion['osc-number-title'] = Convert-RecordsToScoredList -Records $numberRecords
$expansion['osc-one-word'] = Convert-RecordsToScoredList -Records $oneWordRecords
$expansion['trv-animal-title'] = Convert-RecordsToScoredList -Records $animalRecords
$expansion['trv-city-title'] = Convert-RecordsToScoredList -Records $cityRecords

$grandTotal += $expansion['osc-color-title'].Count + $expansion['osc-number-title'].Count + $expansion['osc-one-word'].Count +
  $expansion['trv-animal-title'].Count + $expansion['trv-city-title'].Count
Write-Output "Title additions: color=$($expansion['osc-color-title'].Count), number=$($expansion['osc-number-title'].Count), one-word=$($expansion['osc-one-word'].Count), animal=$($expansion['trv-animal-title'].Count), city=$($expansion['trv-city-title'].Count)"

# Serialize manually per prompt to avoid PowerShell ConvertTo-Json 0- or 1-element array unrolling bugs
$propParts = New-Object System.Collections.Generic.List[string]
foreach ($key in $expansion.Keys) {
  $kJson = ConvertTo-Json -InputObject ([string]$key) -Compress
  $arr = $expansion[$key]
  $tupleJsons = New-Object System.Collections.Generic.List[string]
  foreach ($tuple in $arr) {
    $tJson = ConvertTo-Json -InputObject $tuple -Compress
    $tupleJsons.Add($tJson)
  }
  $propParts.Add("${kJson}:[$($tupleJsons -join ',')]")
}
$json = "{$($propParts -join ',')}"

$jsContent = @"
// Auto-generated multi-source dataset (Wikidata SPARQL + English Wikipedia category/list API)
// Tuple schema: [canonical, points, picks, fact, sitelinks] (auto-scored tail capped at +85; +100 reserved for curation.js gems)
(function () {
  "use strict";
  window.Krillion = window.Krillion || {};
  window.Krillion.WikidataExpansion = $json;
})();
"@

[System.IO.File]::WriteAllText($outPath, $jsContent, [System.Text.UTF8Encoding]::new($false))
$bytes = (Get-Item $outPath).Length
Write-Output "Wrote $outPath ($bytes bytes) with $grandTotal total scored entries across $($expansion.Count) prompts."
