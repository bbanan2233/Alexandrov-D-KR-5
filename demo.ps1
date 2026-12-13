$ErrorActionPreference = 'Stop'
function Invoke-ControlWorkDocker {
    & docker @args
    if ($LASTEXITCODE -ne 0) { throw "Docker returned $LASTEXITCODE" }
}
Push-Location $PSScriptRoot
$priorPassword = $env:POSTGRES_PASSWORD
try {
    Invoke-ControlWorkDocker compose version
    Write-Host '[1-2] PostgreSQL rollback and HTTP tests'
    $env:POSTGRES_PASSWORD = [guid]::NewGuid().ToString('N')
    try {
        Invoke-ControlWorkDocker compose -f practice-13/compose.yaml run --rm checks
    } finally {
        Invoke-ControlWorkDocker compose -f practice-13/compose.yaml down
    }
    $env:POSTGRES_PASSWORD = $priorPassword
    Write-Host '[3] Building API and PostgreSQL'
    Set-Location practice-14
    if (!(Test-Path .env) -and !$env:POSTGRES_PASSWORD) {
        "POSTGRES_PASSWORD=$([guid]::NewGuid().ToString('N'))" | Set-Content .env -Encoding ascii
    }
    Invoke-ControlWorkDocker compose up --build -d --wait
    Invoke-ControlWorkDocker ps --filter label=com.docker.compose.project=kr5
    Write-Host '[4] Compare X-Request-Id and requestId'
    $response = Invoke-WebRequest http://localhost:5505/api/health -UseBasicParsing
    Write-Host "HTTP $($response.StatusCode)  X-Request-Id: $($response.Headers['X-Request-Id'])"
    Write-Host $response.Content
    Invoke-ControlWorkDocker compose logs --tail 10 api
    Write-Host 'Stop later: docker compose -f practice-14/compose.yaml down'
} finally {
    $env:POSTGRES_PASSWORD = $priorPassword
    Pop-Location
}
