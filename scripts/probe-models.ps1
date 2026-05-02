$key = 'VENICE_INFERENCE_KEY_Xz64OoFpaEBgh4KDhJ8csMFNKdlysiZDUxwOB31RDk'
$h = @{ Authorization = "Bearer $key" }
$m = Invoke-RestMethod -Uri 'https://api.venice.ai/api/v1/models?type=music' -Headers $h
foreach ($model in $m.data) {
  $spec = $model.model_spec
  Write-Host "=== $($model.id) ===" -ForegroundColor Cyan
  Write-Host "  supports_lyrics: $($spec.supports_lyrics)"
  Write-Host "  lyrics_required: $($spec.lyrics_required)"
  Write-Host "  supports_lyrics_optimizer: $($spec.supports_lyrics_optimizer)"
  Write-Host "  supports_force_instrumental: $($spec.supports_force_instrumental)"
  Write-Host "  supports_speed: $($spec.supports_speed)"
  Write-Host "  supports_language_code: $($spec.supports_language_code)"
  Write-Host "  voices: $($spec.voices -join ', ')"
  Write-Host "  default_voice: $($spec.default_voice)"
  if ($spec.pricing.durations) {
    Write-Host "  duration tiers:"
    $spec.pricing.durations | ConvertTo-Json -Depth 5 | Write-Host
  }
  if ($spec.pricing.per_second) { Write-Host "  per_second: $($spec.pricing.per_second)" }
  if ($spec.pricing.generation) { Write-Host "  per_generation: $($spec.pricing.generation)" }
  Write-Host ""
}
