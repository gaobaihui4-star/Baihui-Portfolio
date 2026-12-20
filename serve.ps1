# Local preview server for the portfolio site.
# Run it with preview.bat (double-click), or:
#   powershell -NoProfile -ExecutionPolicy Bypass -File ".\serve.ps1"
# A local HTTP address is required because YouTube refuses to play
# embedded videos on file:// pages (player error 153, missing Referer).

$root = $PSScriptRoot
$port = 8080

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")

try {
    $listener.Start()
} catch {
    Write-Host ""
    Write-Host "  Could not start the preview server on port $port." -ForegroundColor Red
    Write-Host "  The port may already be used by another program."
    Write-Host "  Close other preview windows and try again."
    Write-Host ""
    Read-Host "Press Enter to close"
    exit 1
}

$mime = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "text/javascript; charset=utf-8"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".png"  = "image/png"
    ".gif"  = "image/gif"
    ".webp" = "image/webp"
    ".svg"  = "image/svg+xml"
    ".pdf"  = "application/pdf"
    ".ico"  = "image/x-icon"
}

Write-Host ""
Write-Host "  Portfolio preview running at http://localhost:$port/"
Write-Host "  Open: http://localhost:$port/"
Write-Host "  Keep this window open. Press Ctrl+C to stop."
Write-Host ""

Start-Process "http://localhost:$port/"

while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $path = $ctx.Request.Url.AbsolutePath
    if ($path -eq "/") { $path = "/index.html" }

    $file = Join-Path $root ($path.TrimStart("/") -replace "/", "\")

    try {
        if (Test-Path $file -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($file).ToLower()
            $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
            $bytes = [System.IO.File]::ReadAllBytes($file)
            $ctx.Response.ContentLength64 = $bytes.Length
            $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $ctx.Response.StatusCode = 404
        }
    } catch {
    }

    try { $ctx.Response.OutputStream.Close() } catch {}
}
