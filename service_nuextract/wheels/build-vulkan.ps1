# Build llama-cpp-python from source with Vulkan GPU acceleration.
# For the Intel Iris Xe (no CUDA), Vulkan is the GPU offload path.
#
# Run from an activated service_nuextract venv:
#   .\.venv\Scripts\Activate.ps1
#   .\wheels\build-vulkan.ps1
#
# Requires:
#   - Visual Studio Build Tools (Desktop C++ workload) + CMake
#   - LunarG Vulkan SDK (sets VULKAN_SDK env var) — RESTART shell after install
#     https://vulkan.lunarg.com/sdk/home#windows

$ErrorActionPreference = "Stop"

if (-not $env:VIRTUAL_ENV) {
    Write-Warning "No active virtualenv detected. Activate the service venv first:"
    Write-Warning "  .\.venv\Scripts\Activate.ps1"
}

if (-not $env:VULKAN_SDK) {
    Write-Error "VULKAN_SDK is not set. Install the LunarG Vulkan SDK and restart your shell."
    exit 1
}
Write-Host "Using Vulkan SDK at: $env:VULKAN_SDK" -ForegroundColor Cyan

Write-Host "Building llama-cpp-python (Vulkan) from source..." -ForegroundColor Cyan

# Current llama.cpp uses the GGML_ prefix; -DGGML_VULKAN=on enables the Vulkan
# backend. (Older docs used the deprecated -DLLAMA_VULKAN=on.)
$env:CMAKE_ARGS = "-DGGML_VULKAN=on"
pip install llama-cpp-python `
    --upgrade --force-reinstall --no-cache-dir --no-binary llama-cpp-python

Write-Host "Done." -ForegroundColor Green
Write-Host "To actually offload to the GPU, set GGUF_N_GPU_LAYERS (see gguf_extractor.py)." -ForegroundColor Yellow
Write-Host 'Verify Vulkan is compiled in: run the service and watch the startup log for a Vulkan device line.'
