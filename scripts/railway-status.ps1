$token = '36df75e9-5eca-44d3-87ed-c9faeda98b01'
$projectId = '07f1cc76-0f88-4bcc-95c7-1ccf0daf5c08'
$serviceId = '1bf1fa57-c7da-4e2a-8b11-dcbc1ebdc3ee'

$query = @'
query latestDeployment($projectId: String!, $serviceId: String!) {
  deployments(first: 5, input: { projectId: $projectId, serviceId: $serviceId }) {
    edges {
      node {
        id
        status
        createdAt
        url
        staticUrl
      }
    }
  }
}
'@

$body = @{
  query = $query
  variables = @{ projectId = $projectId; serviceId = $serviceId }
} | ConvertTo-Json -Depth 5

$h = @{ Authorization = "Bearer $token"; 'Content-Type' = 'application/json' }
try {
  $r = Invoke-RestMethod -Uri 'https://backboard.railway.app/graphql/v2' -Method Post -Headers $h -Body $body
  $r | ConvertTo-Json -Depth 10
} catch {
  Write-Host ("err: {0}" -f $_.Exception.Message)
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
}
