$base = 'https://vibesmith.up.railway.app'
$h = @{ 'Content-Type' = 'application/json' }

Write-Host "=== Test music queue via prod ===" -ForegroundColor Cyan
$body = @{ type = 'music'; prompt = 'Ambient electronic, 80 BPM, warm analog synth pads, soft piano notes, dreamy progression' } | ConvertTo-Json
try {
  $r = Invoke-RestMethod -Uri "$base/api/generate" -Method Post -Headers $h -Body $body
  $r | ConvertTo-Json -Depth 10
  if ($r.queueId) {
    Write-Host ("Queue OK queueId={0} model={1}" -f $r.queueId, $r.model) -ForegroundColor Green

    Write-Host ""
    Write-Host "=== Poll music-status ==="
    $sb = @{ queueId = $r.queueId; model = $r.model } | ConvertTo-Json
    for ($i=1; $i -le 12; $i++) {
      Start-Sleep -Seconds 6
      try {
        $s = Invoke-RestMethod -Uri "$base/api/music-status" -Method Post -Headers $h -Body $sb
        Write-Host ("Attempt {0}: status={1}" -f $i, $s.status)
        if ($s.status -eq 'COMPLETE' -and $s.musicBase64) {
          Write-Host ("MUSIC READY length={0}" -f $s.musicBase64.Length) -ForegroundColor Green
          break
        }
      } catch {
        Write-Host ("status err: {0}" -f $_.Exception.Message)
        if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
      }
    }
  } else {
    Write-Host "NO queueId returned!" -ForegroundColor Red
  }
} catch {
  Write-Host ("ERR: {0}" -f $_.Exception.Message)
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
}
