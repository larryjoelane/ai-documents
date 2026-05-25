# Build llama-cpp-python from source, CPU-only, tuned for this machine.
# Use when a prebuilt wheel crashes or isn't available for your CPU/Python.
#
# Run from an activated service_nuextract venv:
#   .\.venv\Scripts\Activate.ps1
#   .\wheels\build-cpu.ps1
#
# Requires: Visual Studio Build Tools (Desktop C++ workload) + CMake.

$ErrorActionPreference = "Stop"

if (-not $env:VIRTUAL_ENV) {
    Write-Warning "No active virtualenv detected. Activate the service venv first:"
    Write-Warning "  .\.venv\Scripts\Activate.ps1"
}

Write-Host "Building llama-cpp-python (CPU) from source..." -ForegroundColor Cyan

# No CMAKE_ARGS = default CPU build. --no-binary forces a source compile so the
# binary is built for THIS CPU's instruction set (avoids the illegal-instruction
# crash seen with generic prebuilt wheels on hybrid CPUs).
$env:CMAKE_ARGS = ""
pip install llama-cpp-python `
    --upgrade --force-reinstall --no-cache-dir --no-binary llama-cpp-python

Write-Host "Done. Verify with:" -ForegroundColor Green
Write-Host '  python -c "import llama_cpp; print(llama_cpp.__version__)"'
