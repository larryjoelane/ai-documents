# Building llama-cpp-python wheels

The GGUF backend (`NUEXTRACT_BACKEND=gguf`) runs on `llama-cpp-python`. For
most cases you don't need to build anything — the prebuilt CPU wheel works:

```powershell
pip install "llama-cpp-python==0.3.2" --prefer-binary `
  --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cpu
```

> **Why pinned to 0.3.2:** the 0.3.23 prebuilt wheel crashes with
> `STATUS_ILLEGAL_INSTRUCTION` (0xc000001d) on 13th-gen Intel hybrid CPUs
> (P-core/E-core). 0.3.2's `cp311` wheel is known-good on the i7-1355U.

Build from source only when:

- A prebuilt wheel crashes or isn't available for your CPU/Python, **or**
- You want **GPU (Vulkan) acceleration** — there are no prebuilt Vulkan wheels.

## Scripts

| Script              | What it builds                                        |
|---------------------|-------------------------------------------------------|
| `build-cpu.ps1`     | CPU-only wheel compiled for *this* machine's CPU.     |
| `build-vulkan.ps1`  | Vulkan-accelerated wheel (offloads to the GPU).       |

Both compile from source into the active venv. Activate the service venv
first:

```powershell
cd ..\         # service_nuextract
.\.venv\Scripts\Activate.ps1
cd wheels
.\build-cpu.ps1       # or .\build-vulkan.ps1
```

## Prerequisites (both builds)

- **Visual Studio Build Tools** with the "Desktop development with C++"
  workload (provides MSVC + CMake). Without it you'll see
  `Can't find 'nmake' or 'CMAKE_C_COMPILER'`.
- **Long-path support** — the source tarball has paths over Windows'
  260-char limit. If extraction fails, enable once in an **admin** shell:
  ```powershell
  New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" `
    -Name "LongPathsEnabled" -Value 1 -PropertyType DWORD -Force
  ```
  then reboot.

## Extra prerequisite for Vulkan

- **LunarG Vulkan SDK** — https://vulkan.lunarg.com/sdk/home#windows
  The installer sets the `VULKAN_SDK` env var and adds its `Bin` to PATH.
  **Restart your shell after installing** so the build can find it.

## Vulkan on Intel Iris Xe — honest expectations

The Iris Xe is integrated graphics with no dedicated VRAM (it shares system
RAM) and modest compute. Offloading a 3.8B model to it via Vulkan may be only
**modestly faster than CPU** (sometimes ~1.5-3x, sometimes barely better, due
to the shared-memory bandwidth bottleneck) — not the dramatic speedup a
discrete GPU would give. Worth testing; don't expect miracles.

After a Vulkan build, the model still loads via `gguf_extractor.py`. To
actually offload layers to the GPU you'll need to pass `n_gpu_layers` to the
`Llama(...)` constructor — see the TODO note in `gguf_extractor.py`.
