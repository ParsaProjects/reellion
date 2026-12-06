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
  param([string]$Desc)
  if (-not $Desc) { return $false }
  $d = $Desc.Trim()
  if ($d -match '^(?:Wikimedia list article|Wikimedia category|short story by|novel by|television series|video game|media franchise|film trilogy|film series)\b') { return $true }
  if ($d -match '(?i)\b(?:upcoming|unreleased|television film|TV film|TV special|television special|short film|animated short|commercial|advertisement|theme park|amusement ride|web series)\b') { return $true }
  if ($d -match '\b(?:2026|2027|2028|2029|2030)\b.*\bfilm\b') { return $true }
  return $false
}

function Get-WikipediaCategoryTitles {
  param([string[]]$Categories)
  $titles = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
  foreach ($cat in $Categories) {
    $continueToken = $null
    do {
      $url = "${wikiApiEndpoint}?action=query&list=categorymembers&cmtitle=$([System.Uri]::EscapeDataString($cat))&cmlimit=250&cmnamespace=0&cmtype=page&format=json"
      if ($continueToken) {
        $url += "&cmcontinue=$([System.Uri]::EscapeDataString($continueToken))"
      }
      $resp = Invoke-JsonWithRetry -Url $url -Headers $apiHeaders -TimeoutSec 25 -DelayMs 850
      if ($resp.query -and $resp.query.categorymembers) {
        foreach ($m in $resp.query.categorymembers) {
          if ($m.title) {
            $t = $m.title.Trim()
            if ($t -notmatch '^(?:List|Index|Category|Template|Portal|Academy Award for)\b' -and $t -notmatch '\bfilmography$') {
              [void]$titles.Add($t)
            }
          }
        }
      }
      $continueToken = if ($resp.continue -and $resp.continue.cmcontinue) { $resp.continue.cmcontinue } else { $null }
    } while ($continueToken)
  }
  return @($titles)
}

function Resolve-WikipediaTitlesToRecords {
  param(
    [string[]]$Titles,
    [hashtable]$EntityCache,
    [System.Collections.Generic.HashSet[string]]$ExistingNorms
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
    $url = "${wdApiEndpoint}?action=wbgetentities&ids=$($batch -join '|')&props=labels|descriptions|sitelinks|claims&languages=en|mul&format=json"
    $resp = Invoke-JsonWithRetry -Url $url -Headers $apiHeaders -TimeoutSec 25 -DelayMs 850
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
      if ($blockedP31.Contains($id)) { $isBlocked = $true }
      if ($allowedFilmP31.Contains($id)) { $isAllowed = $true }
    }
    if ($isBlocked -or -not $isAllowed) { continue }

    $rawDesc = if ($ent.descriptions -and $ent.descriptions.en -and $ent.descriptions.en.value) { $ent.descriptions.en.value } else { '' }
    if (Test-IsBlockedDescription $rawDesc) { continue }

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

    $records.Add([pscustomobject]@{
      label     = $label
      sitelinks = [int]$slCount
      desc      = $rawDesc
    })
  }
  return $records
}

function Convert-BindingsToRecords {
  param($Bindings)
  $records = New-Object System.Collections.Generic.List[object]
  foreach ($b in $Bindings) {
    if (-not $b.label -or -not $b.label.value) { continue }
    $rawDesc = if ($b.desc -and $b.desc.value) { $b.desc.value } else { '' }
    if (Test-IsBlockedDescription $rawDesc) { continue }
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

    if (-not $byNorm.ContainsKey($norm)) {
      $byNorm[$norm] = [pscustomobject]@{
        label     = $label
        sitelinks = $sitelinks
        desc      = $desc
      }
    } else {
      $existing = $byNorm[$norm]
      if ($sitelinks -gt $existing.sitelinks) {
        $bestDesc = if ($desc) { $desc } else { $existing.desc }
        $byNorm[$norm] = [pscustomobject]@{
          label     = $label
          sitelinks = $sitelinks
          desc      = $bestDesc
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
    # 5-tuple: [canonical, points, picks, fact, sitelinks]
    $out.Add(@([string]$item.label, [int]$pts, [int]$picks, [string]$fact, [int]$item.sitelinks))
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
  'gen-time-travel'    = Build-FilmQuery '{ ?film wdt:P136 wd:Q182154 . } UNION { ?film wdt:P921 wd:Q182154 . }' 250
  'gen-heist'          = Build-FilmQuery '?film wdt:P136 wd:Q496523 .' 300
  'gen-superhero'      = Build-FilmQuery '?film wdt:P136 wd:Q1535153 .' 350
  'gen-horror'         = Build-FilmQuery '?film wdt:P136 wd:Q200092 .' 400
  'gen-sports'         = Build-FilmQuery '?film wdt:P136 wd:Q1339864 .' 300
  'gen-courtroom'      = Build-FilmQuery '?film wdt:P136 wd:Q17013749 .' 250
  'gen-bond'           = Build-FilmQuery '?film wdt:P179 wd:Q2484680 .' 120
  'gen-videogame'      = Build-FilmQuery '?film wdt:P144 ?vg . ?vg wdt:P31 wd:Q7889 .' 250
  'gen-romcom'         = Build-NotableFilmQuery '?film wdt:P136 wd:Q860626 .' 22 300
  'gen-comedy'         = Build-NotableFilmQuery '?film wdt:P136 wd:Q157443 .' 35 300
  'gen-holiday'        = Build-NotableFilmQuery '?film wdt:P136 wd:Q28026639 .' 12 250
  'gen-coming-of-age'  = Build-NotableFilmQuery '?film wdt:P136 wd:Q212781 .' 14 250
  'gen-zombie'         = Build-NotableFilmQuery '{ ?film wdt:P136 wd:Q2398004 . } UNION { ?film wdt:P136 wd:Q580850 . }' 12 250
  'gen-western'        = Build-NotableFilmQuery '?film wdt:P136 wd:Q172980 .' 20 300
  'gen-war'            = Build-NotableFilmQuery '?film wdt:P136 wd:Q369747 .' 24 300
  'gen-mystery'        = Build-NotableFilmQuery '?film wdt:P136 wd:Q1200678 .' 22 300
  'gen-dystopia'       = Build-NotableFilmQuery '{ ?film wdt:P136 wd:Q1762165 . } UNION { ?film wdt:P136 wd:Q174526 . }' 16 250
  'gen-monster'        = Build-NotableFilmQuery '{ ?film wdt:P136 wd:Q2118815 . } UNION { ?film wdt:P136 wd:Q1194365 . }' 12 250
  'gen-roadtrip'       = Build-NotableFilmQuery '?film wdt:P136 wd:Q628165 .' 14 250
  'gen-spy'            = Build-NotableFilmQuery '?film wdt:P136 wd:Q2297927 .' 18 280
  'fra-star-wars'      = Build-FilmQuery '?film wdt:P179 wd:Q462 .' 80
  'fra-harry-potter'   = Build-FilmQuery '{ ?film wdt:P179 wd:Q216930 . } UNION { ?film wdt:P179 wd:Q28032946 . }' 80
  'fra-mcu'            = Build-FilmQuery '?film wdt:P179 wd:Q642878 .' 100
  'fra-fast-furious'   = Build-FilmQuery '?film wdt:P179 wd:Q1549940 .' 80
  'fra-jurassic'       = Build-FilmQuery '?film wdt:P179 wd:Q210111 .' 120
  'fra-tolkien-fantasy'= Build-NotableFilmQuery '?film wdt:P136 wd:Q157394 . ?film wdt:P136 wd:Q319221 .' 18 220
  'trv-a24'            = Build-FilmQuery '{ ?film wdt:P750 wd:Q16136988 . } UNION { ?film wdt:P272 wd:Q16136988 . }' 220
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
  'gen-bond'           = @('Category:James_Bond_films')
  'gen-videogame'      = @('Category:Live-action_films_based_on_video_games', 'Category:Animated_films_based_on_video_games')
  'gen-space'          = @('Category:Films_set_in_outer_space', 'Category:Space_adventure_films')
  'gen-zombie'         = @('Category:Zombie_films', 'Category:Post-apocalyptic_films')
  'gen-monster'        = @('Category:Kaiju_films', 'Category:Giant_monster_films')
  'gen-holiday'        = @('Category:American_Christmas_comedy_films', 'Category:American_Christmas_drama_films')
  'fra-star-wars'      = @('Category:Star_Wars_films')
  'fra-harry-potter'   = @('Category:Harry_Potter_films', 'Category:Fantastic_Beasts_films')
  'fra-mcu'            = @('Category:Marvel_Cinematic_Universe_films')
  'fra-fast-furious'   = @('Category:Fast_&_Furious_films')
  'fra-tolkien-fantasy'= @('Category:Sword_and_sorcery_films', 'Category:High_fantasy_films', 'Category:Films_about_dragons')
  'trv-twist-ending'   = @('Category:Films_with_surprise_endings')
  'ani-pixar'          = @('Category:Pixar_animated_films')
  'ani-disney'        = @('Category:Walt_Disney_Animation_Studios_films')
  'ani-dreamworks'    = @('Category:DreamWorks_Animation_films')
}

$entityCache = @{}
$expansion = [ordered]@{}
$grandTotal = 0

foreach ($key in $queries.Keys) {
  Write-Output "Aggregating $key..."
  $combined = New-Object System.Collections.Generic.List[object]

  $wdNorms = [System.Collections.Generic.HashSet[string]]::new()
  try {
    $bindings = Invoke-Sparql -Query $queries[$key]
    $wdRecords = Convert-BindingsToRecords -Bindings $bindings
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
      $wikiRecords = Resolve-WikipediaTitlesToRecords -Titles $wikiTitles -EntityCache $entityCache -ExistingNorms $wdNorms
      $wikiCount = $wikiRecords.Count
      foreach ($rec in $wikiRecords) { $combined.Add($rec) }
    } catch {
      Write-Warning "Wikipedia category fetch failed for $key : $($_.Exception.Message)"
    }
  }

  $list = Convert-RecordsToScoredList -Records $combined
  $expansion[$key] = $list
  $grandTotal += $list.Count
  Write-Output ("  -> {0} unique films (wikidata={1}, wikipedia={2})" -f $list.Count, $wdRecords.Count, $wikiCount)
}

# Broad query of notable feature films (with sitelinks >= 35) for title-pattern prompts
Write-Output "Querying Wikidata notable feature films (sitelinks >= 35) for title-pattern prompts..."
$topQuery = @"
SELECT ?film ?label ?desc ?sitelinks WHERE {
  ?film wdt:P31 wd:Q11424 .
  ?film wikibase:sitelinks ?sitelinks . FILTER(?sitelinks >= 35)
  OPTIONAL { ?film rdfs:label ?enL . FILTER(LANG(?enL) = "en") }
  OPTIONAL { ?film rdfs:label ?mulL . FILTER(LANG(?mulL) = "mul") }
  BIND(COALESCE(?enL, ?mulL) AS ?label)
  FILTER(BOUND(?label))
  OPTIONAL { ?film schema:description ?desc . FILTER(LANG(?desc) = "en") }
}
ORDER BY DESC(?sitelinks)
LIMIT 3000
"@
$topBindings = @()
try {
  $topBindings = Invoke-Sparql -Query $topQuery
} catch {
  Write-Warning "Title-pattern broad query failed: $($_.Exception.Message)"
}

$colorRegex = '(?i)\b(red|blue|green|black|white|yellow|pink|purple|orange|gold|golden|silver|crimson|scarlet|violet|amber|gray|grey|brown)\b'
$numberRegex = '(?i)(?:^|\s)(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)(?:\s|$)'
$oneWordRegex = '^[A-Za-z0-9\-\.\!'':]+$'
$animalRegex = '(?i)\b(lion|jaws|shark|wolf|wolves|panther|lamb|lambs|dog|dogs|cat|cats|tiger|dragon|bear|bears|bird|mockingbird|eagle|hawk|falcon|fox|horse|monkey|ape|apes|bat|spider|ant|ants|bee|fly|beetle|duck|chicken|rat|mouse|mice|pig|cow|bull|goat|sheep|whale|dolphin|fish|octopus|snake|snakes|crocodile|frog|turtle|owl|crow|raven|swan|lobster|crab|panda|monkey|gorilla)\b'
$cityRegex = '(?i)\b(new york|los angeles|chicago|seattle|las vegas|miami|boston|san francisco|hollywood|nashville|philadelphia|paris|london|tokyo|rome|venice|bruges|berlin|vienna|prague|amsterdam|dublin|munich|moscow|cairo|casablanca|rio|madagascar|vietnam|america|mexico|france|italy|spain|japan|china|india|ireland|scotland|texas|california|alabama|fargo|brooklyn|manhattan)\b'

$colorRecords = New-Object System.Collections.Generic.List[object]
$numberRecords = New-Object System.Collections.Generic.List[object]
$oneWordRecords = New-Object System.Collections.Generic.List[object]
$animalRecords = New-Object System.Collections.Generic.List[object]
$cityRecords = New-Object System.Collections.Generic.List[object]
$dec80sRecords = New-Object System.Collections.Generic.List[object]
$dec90sRecords = New-Object System.Collections.Generic.List[object]
$dec00sRecords = New-Object System.Collections.Generic.List[object]
$dec10sRecords = New-Object System.Collections.Generic.List[object]
$dec20sRecords = New-Object System.Collections.Generic.List[object]

foreach ($rec in (Convert-BindingsToRecords -Bindings $topBindings)) {
  $lbl = $rec.label
  if (-not $lbl) { continue }
  if ($lbl -match $colorRegex) { $colorRecords.Add($rec) }
  if ($lbl -match $numberRegex) { $numberRecords.Add($rec) }
  if ($lbl -notmatch '\s' -and $lbl -match $oneWordRegex -and $lbl.Length -ge 2 -and $lbl.Length -le 22) {
    $oneWordRecords.Add($rec)
  }
  if ($lbl -match $animalRegex) { $animalRecords.Add($rec) }
  if ($lbl -match $cityRegex) { $cityRecords.Add($rec) }
  if ($rec.desc -match '\b(198\d|199\d|200\d|201\d|202\d)\b') {
    $yr = [int]$matches[1]
    if ($yr -ge 1980 -and $yr -le 1989) { $dec80sRecords.Add($rec) }
    elseif ($yr -ge 1990 -and $yr -le 1999) { $dec90sRecords.Add($rec) }
    elseif ($yr -ge 2000 -and $yr -le 2009) { $dec00sRecords.Add($rec) }
    elseif ($yr -ge 2010 -and $yr -le 2019) { $dec10sRecords.Add($rec) }
    elseif ($yr -ge 2020 -and $yr -le 2029) { $dec20sRecords.Add($rec) }
  }
}

$expansion['osc-color-title'] = Convert-RecordsToScoredList -Records $colorRecords
$expansion['osc-number-title'] = Convert-RecordsToScoredList -Records $numberRecords
$expansion['osc-one-word'] = Convert-RecordsToScoredList -Records $oneWordRecords
$expansion['trv-animal-title'] = Convert-RecordsToScoredList -Records $animalRecords
$expansion['trv-city-title'] = Convert-RecordsToScoredList -Records $cityRecords
$expansion['dec-1980s'] = Convert-RecordsToScoredList -Records $dec80sRecords
$expansion['dec-1990s'] = Convert-RecordsToScoredList -Records $dec90sRecords
$expansion['dec-2000s'] = Convert-RecordsToScoredList -Records $dec00sRecords
$expansion['dec-2010s'] = Convert-RecordsToScoredList -Records $dec10sRecords
$expansion['dec-2020s'] = Convert-RecordsToScoredList -Records $dec20sRecords

$grandTotal += $expansion['osc-color-title'].Count + $expansion['osc-number-title'].Count + $expansion['osc-one-word'].Count +
  $expansion['trv-animal-title'].Count + $expansion['trv-city-title'].Count +
  $expansion['dec-1980s'].Count + $expansion['dec-1990s'].Count + $expansion['dec-2000s'].Count +
  $expansion['dec-2010s'].Count + $expansion['dec-2020s'].Count
Write-Output "Title/decade additions: color=$($expansion['osc-color-title'].Count), number=$($expansion['osc-number-title'].Count), one-word=$($expansion['osc-one-word'].Count), animal=$($expansion['trv-animal-title'].Count), city=$($expansion['trv-city-title'].Count), 80s=$($expansion['dec-1980s'].Count), 90s=$($expansion['dec-1990s'].Count), 00s=$($expansion['dec-2000s'].Count), 10s=$($expansion['dec-2010s'].Count), 20s=$($expansion['dec-2020s'].Count)"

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
