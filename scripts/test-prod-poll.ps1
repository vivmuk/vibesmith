$base = 'https://vibesmith.up.railway.app'
$h = @{ 'Content-Type' = 'application/json' }

$body = @{ type = 'music'; prompt = 'Warm ambient electronic, 80 BPM, gentle synth pads, dreamy atmospheric instrumental' } | ConvertTo-Json
$queue = Invoke-RestMethod -Uri "$base/api/generate" -Method Post -Headers $h -Body $body
Write-Host ("queueId={0} model={1}" -f $queue.queueId, $queue.model)

if (-not $queue.queueId) { Write-Host "no queueId" -ForegroundColor Red; exit 1 }

$pollBody = @{ queueId = $queue.queueId; model = $queue.model } | ConvertTo-Json
for ($i=1; $i -le 20; $i++) {
  Start-Sleep -Seconds 8
  try {
    $s = Invoke-RestMethod -Uri "$base/api/music-status" -Method Post -Headers $h -Body $pollBody
    Write-Host ("attempt {0}: status={1}" -f $i, $s.status)
    if ($s.status -eq 'COMPLETE' -and $s.musicBase64) {
      Write-Host ("MUSIC READY base64Length={0}" -f $s.musicBase64.Length) -ForegroundColor Green
      break
    }
  } catch {
    Write-Host ("err: {0}" -f $_.Exception.Message)
    if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
  }
}
