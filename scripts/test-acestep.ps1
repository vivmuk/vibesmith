$ErrorActionPreference = 'Stop'
$key = 'VENICE_INFERENCE_KEY_Xz64OoFpaEBgh4KDhJ8csMFNKdlysiZDUxwOB31RDk'
$h = @{ Authorization = "Bearer $key"; 'Content-Type' = 'application/json' }

Write-Host "=== Quote ===" -ForegroundColor Cyan
$qb = @{ model = 'ace-step-15'; duration_seconds = 60 } | ConvertTo-Json
try {
  $q = Invoke-RestMethod -Uri 'https://api.venice.ai/api/v1/audio/quote' -Method Post -Headers $h -Body $qb
  Write-Host "quote: $($q.quote)"
} catch {
  Write-Host "QUOTE ERROR: $($_.Exception.Message)"
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
}

Write-Host ""
Write-Host "=== Queue (instrumental, no lyrics) ===" -ForegroundColor Cyan
$qb2 = @{
  model = 'ace-step-15'
  prompt = 'Ambient electronic, 80 BPM, warm analog synth pads, soft piano notes, dreamy progression'
  duration_seconds = 60
} | ConvertTo-Json
try {
  $r = Invoke-RestMethod -Uri 'https://api.venice.ai/api/v1/audio/queue' -Method Post -Headers $h -Body $qb2
  Write-Host "queue_id: $($r.queue_id)"
  Write-Host "model: $($r.model)"
  $script:qid = $r.queue_id
  $script:m = $r.model
} catch {
  Write-Host "QUEUE ERROR: $($_.Exception.Message)"
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
  exit 1
}

Write-Host ""
Write-Host "=== Poll ===" -ForegroundColor Cyan
$rb = @{ model = $script:m; queue_id = $script:qid } | ConvertTo-Json
for ($i=1; $i -le 10; $i++) {
  Start-Sleep -Seconds 6
  try {
    $resp = Invoke-WebRequest -Uri 'https://api.venice.ai/api/v1/audio/retrieve' -Method Post -Headers $h -Body $rb -ErrorAction Stop
    $ct = $resp.Headers['Content-Type']
    Write-Host ("Attempt {0}: status={1} ct={2}" -f $i, $resp.StatusCode, $ct)
    if ($ct -like 'audio/*') {
      Write-Host ("AUDIO ready bytes={0}" -f $resp.Content.Length) -ForegroundColor Green
      break
    } else {
      Write-Host $resp.Content
    }
  } catch {
    Write-Host ("ERROR attempt {0}: {1}" -f $i, $_.Exception.Message)
    if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
  }
}
