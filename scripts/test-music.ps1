$ErrorActionPreference = 'Stop'
$key = 'VENICE_INFERENCE_KEY_Xz64OoFpaEBgh4KDhJ8csMFNKdlysiZDUxwOB31RDk'
$headers = @{ 'Authorization' = "Bearer $key"; 'Content-Type' = 'application/json' }

Write-Host "=== STEP 1: Quote ===" -ForegroundColor Cyan
$quoteBody = @{ model = 'minimax-music-v2'; duration_seconds = 30 } | ConvertTo-Json
try {
  $quote = Invoke-RestMethod -Uri 'https://api.venice.ai/api/v1/audio/quote' -Method Post -Headers $headers -Body $quoteBody
  $quote | ConvertTo-Json -Depth 10
} catch {
  Write-Host "QUOTE ERROR" -ForegroundColor Red
  Write-Host $_.Exception.Message
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
}

Write-Host ""
Write-Host "=== STEP 2: Queue ===" -ForegroundColor Cyan
$queueBody = @{
  model = 'minimax-music-v2'
  prompt = 'Ambient electronic, 80 BPM, warm analog synth pads, soft piano notes, dreamy progression'
  duration_seconds = 30
  force_instrumental = $true
} | ConvertTo-Json
try {
  $queue = Invoke-RestMethod -Uri 'https://api.venice.ai/api/v1/audio/queue' -Method Post -Headers $headers -Body $queueBody
  $queue | ConvertTo-Json -Depth 10
  $script:queueId = $queue.queue_id
  $script:model = $queue.model
} catch {
  Write-Host "QUEUE ERROR" -ForegroundColor Red
  Write-Host $_.Exception.Message
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
  exit 1
}

if (-not $script:queueId) { Write-Host "No queue_id"; exit 1 }

Write-Host ""
Write-Host "=== STEP 3: Poll Retrieve ===" -ForegroundColor Cyan
$retrieveBody = @{ model = $script:model; queue_id = $script:queueId } | ConvertTo-Json
for ($i=1; $i -le 8; $i++) {
  Start-Sleep -Seconds 5
  try {
    $resp = Invoke-WebRequest -Uri 'https://api.venice.ai/api/v1/audio/retrieve' -Method Post -Headers $headers -Body $retrieveBody -ErrorAction Stop
    $ct = $resp.Headers['Content-Type']
    Write-Host ("Attempt {0} - Status {1}, Content-Type {2}" -f $i, $resp.StatusCode, $ct)
    if ($ct -like 'audio/*') {
      Write-Host ("AUDIO READY bytes={0}" -f $resp.Content.Length) -ForegroundColor Green
      break
    } else {
      Write-Host $resp.Content
    }
  } catch {
    Write-Host ("RETRIEVE ERROR attempt {0}" -f $i) -ForegroundColor Red
    Write-Host $_.Exception.Message
    if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
  }
}
