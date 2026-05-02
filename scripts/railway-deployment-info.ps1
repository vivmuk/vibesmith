$token = '36df75e9-5eca-44d3-87ed-c9faeda98b01'
$projectId = '07f1cc76-0f88-4bcc-95c7-1ccf0daf5c08'
$serviceId = '1bf1fa57-c7da-4e2a-8b11-dcbc1ebdc3ee'
$h = @{ Authorization = "Bearer $token"; 'Content-Type' = 'application/json' }

$query = @'
query depInfo($projectId: String!, $serviceId: String!) {
  deployments(first: 1, input: { projectId: $projectId, serviceId: $serviceId }) {
    edges {
      node {
        id
        status
        createdAt
        meta
      }
    }
  }
  service(id: $serviceId) {
    name
    repoTriggers { edges { node { id branch } } }
    serviceInstances {
      edges {
        node {
          id
          environmentId
          source { repo }
          latestDeployment { id status meta createdAt }
        }
      }
    }
  }
}
'@
$b = @{ query = $query; variables = @{ projectId = $projectId; serviceId = $serviceId } } | ConvertTo-Json -Depth 5
try {
  $r = Invoke-RestMethod -Uri 'https://backboard.railway.app/graphql/v2' -Method Post -Headers $h -Body $b
  $r | ConvertTo-Json -Depth 15
} catch {
  Write-Host ("err: {0}" -f $_.Exception.Message)
  if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
}
