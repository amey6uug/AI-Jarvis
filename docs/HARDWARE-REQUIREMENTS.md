# Hardware Requirements & Model Sizing Guide

> **Added**: November 5, 2025  
> **Purpose**: Help users select appropriate hardware and local AI models for Jarvis Next Gen

---

## Quick Reference

| Use Case | CPU | RAM | GPU | Storage | Example Build |
|----------|-----|-----|-----|---------|---------------|
| **Light** (Basic voice commands) | 4 cores | 8 GB | Integrated | 50 GB SSD | Intel i5-8400, 8GB DDR4 |
| **Standard** (Full features) | 8 cores | 16 GB | GTX 1060 6GB | 200 GB NVMe | AMD Ryzen 7 3700X, RTX 2060 |
| **Performance** (Low latency) | 12 cores | 32 GB | RTX 3060 12GB | 500 GB NVMe | Intel i7-12700K, RTX 3070 |
| **High-End** (Multiple models) | 16+ cores | 64 GB | RTX 4090 24GB | 1 TB NVMe | AMD Ryzen 9 7950X, RTX 4090 |

---

## Detailed Hardware Requirements

### Central Processing Unit (CPU)

| Tier | Cores/Threads | Base Clock | Boost Clock | Use Case |
|------|---------------|------------|-------------|----------|
| **Minimum** | 4 / 8 | 2.0 GHz | 3.5 GHz | CPU-only inference (Whisper tiny, small LLMs) |
| **Recommended** | 8 / 16 | 3.0 GHz | 4.5 GHz | Hybrid workloads, background processing |
| **High-End** | 16+ / 32+ | 3.5 GHz | 5.0+ GHz | Multiple concurrent models, fast preprocessing |

**Recommended CPUs**:
- **Intel**: i5-12600K, i7-13700K, i9-14900K
- **AMD**: Ryzen 5 7600X, Ryzen 7 7700X, Ryzen 9 7950X

**Notes**:
- Whisper models can run CPU-only but are 5-10x slower than GPU
- Llama models need AVX2 instruction set (Intel 2013+, AMD 2015+)
- More cores help with concurrent processing (STT + LLM + TTS)

---

### Memory (RAM)

| Tier | Capacity | Speed | Use Case |
|------|----------|-------|----------|
| **Minimum** | 8 GB | DDR4-2666 | Whisper tiny + Llama 1B + orchestrator |
| **Recommended** | 16 GB | DDR4-3200 | Whisper base + Llama 3B + multiple agents |
| **Performance** | 32 GB | DDR5-5200 | Whisper small + Llama 8B + large context |
| **High-End** | 64+ GB | DDR5-6000 | Whisper large + Llama 70B (quantized) |

**Memory Allocation Guidelines**:
```
Orchestrator:         1-2 GB
Electron Dashboard:   500 MB - 1 GB
Whisper tiny/base:    1-2 GB
Whisper small/medium: 2-5 GB
Whisper large:        10-12 GB
Llama 1B:             2-3 GB
Llama 3B:             4-6 GB
Llama 8B:             10-12 GB
Llama 70B (4-bit):    40-50 GB
Operating System:     2-4 GB
Browser/Apps:         2-4 GB
```

**Recommendations**:
- **8 GB**: Tight but workable with swap file (expect slowdowns)
- **16 GB**: Comfortable for most use cases
- **32 GB**: Recommended for smooth multi-model operation
- **64+ GB**: Enables large context windows (128K tokens) and high-end models

---

### Graphics Processing Unit (GPU)

| Tier | VRAM | CUDA Cores / Stream Processors | TDP | Use Case |
|------|------|-------------------------------|-----|----------|
| **Integrated** | Shared | N/A | 15-65W | CPU fallback only |
| **Entry** | 4-6 GB | ~1500 / ~2000 | 120W | Whisper base, Llama 1B-3B |
| **Mid-Range** | 8-12 GB | ~3500 / ~4500 | 180W | Whisper small, Llama 8B |
| **High-End** | 16-24 GB | ~8000 / ~10000 | 300-450W | Whisper large, Llama 70B (quantized) |

**Recommended GPUs (NVIDIA)**:
- **Budget**: GTX 1660 Super (6GB), RTX 3050 (8GB)
- **Mid-Range**: RTX 3060 (12GB), RTX 4060 Ti (16GB)
- **High-End**: RTX 4070 Ti (12GB), RTX 4080 (16GB), RTX 4090 (24GB)

**Recommended GPUs (AMD)**:
- **Budget**: RX 6600 (8GB), RX 6650 XT (8GB)
- **Mid-Range**: RX 7600 XT (16GB), RX 6700 XT (12GB)
- **High-End**: RX 7900 XT (20GB), RX 7900 XTX (24GB)

**Notes**:
- NVIDIA preferred for CUDA ecosystem (llama.cpp, whisper.cpp, PyTorch)
- AMD ROCm support improving but less mature
- VRAM is more important than raw compute for large models
- Multiple GPUs supported via model sharding (advanced)

---

### Storage

| Tier | Type | Capacity | Speed | Use Case |
|------|------|----------|-------|----------|
| **Minimum** | SATA SSD | 50 GB | 500 MB/s | Orchestrator + 1-2 small models |
| **Recommended** | NVMe Gen3 | 200 GB | 3000 MB/s | Full setup + model cache |
| **Performance** | NVMe Gen4 | 500 GB | 7000 MB/s | Multiple models + datasets |
| **High-End** | NVMe Gen4 RAID | 1+ TB | 14000 MB/s | Model training, large datasets |

**Storage Breakdown**:
```
Operating System:        20-40 GB
Jarvis Orchestrator:     100 MB
Jarvis Dashboard:        200 MB
Node.js + Dependencies:  500 MB
Whisper Models:
  - tiny.en:             75 MB
  - base.en:             150 MB
  - small.en:            500 MB
  - medium.en:           1.5 GB
  - large-v3:            3 GB
Llama Models:
  - 1B (Q4):             700 MB
  - 3B (Q4):             2 GB
  - 8B (Q4):             5 GB
  - 70B (Q4):            40 GB
Coqui TTS Models:
  - VITS Fast:           50 MB
  - VITS Quality:        200 MB
  - XTTS v2:             2 GB
Model Cache:             5-10 GB
Logs + Database:         1-5 GB
User Data:               Variable
```

**Total Recommendations**:
- **Light Setup**: 10 GB (orchestrator + tiny models)
- **Standard Setup**: 30-50 GB (orchestrator + base/small models)
- **Performance Setup**: 100-200 GB (orchestrator + medium/large models)
- **High-End Setup**: 500+ GB (all models + datasets)

---

## Local AI Model Sizing

### Speech-to-Text: Whisper

> **Models**: https://github.com/openai/whisper  
> **Framework**: whisper.cpp (C++) or faster-whisper (Python + CTranslate2)

| Model | Parameters | Size (FP16) | Size (Q8) | RAM (CPU) | VRAM (GPU) | WER† | Speed‡ | Languages |
|-------|------------|-------------|-----------|-----------|------------|------|--------|-----------|
| **tiny.en** | 39M | 75 MB | 40 MB | 1 GB | N/A | 7.5% | ~10x RT | English only |
| **tiny** | 39M | 75 MB | 40 MB | 1 GB | N/A | 9.8% | ~10x RT | Multilingual |
| **base.en** | 74M | 150 MB | 75 MB | 1 GB | 1 GB | 5.8% | ~7x RT | English only |
| **base** | 74M | 150 MB | 75 MB | 1 GB | 1 GB | 7.4% | ~7x RT | Multilingual |
| **small.en** | 244M | 500 MB | 250 MB | 2 GB | 2 GB | 4.1% | ~4x RT | English only |
| **small** | 244M | 500 MB | 250 MB | 2 GB | 2 GB | 5.6% | ~4x RT | Multilingual |
| **medium.en** | 769M | 1.5 GB | 800 MB | 5 GB | 5 GB | 3.2% | ~2x RT | English only |
| **medium** | 769M | 1.5 GB | 800 MB | 5 GB | 5 GB | 4.8% | ~2x RT | Multilingual |
| **large-v3** | 1550M | 3 GB | 1.6 GB | 10 GB | 10 GB | 2.5% | ~1x RT | Multilingual |

**† WER**: Word Error Rate on LibriSpeech test-clean (lower is better)  
**‡ Speed**: Relative to real-time (10x RT = 1s audio processed in 0.1s)

**Recommendations**:
- **English-only**: Use `.en` models for 10-15% better accuracy
- **Real-time requirements**: `small.en` or better (≤4x RT for smooth UX)
- **Accuracy-critical**: `medium.en` or `large-v3` (WER <4%)
- **Multilingual**: Base or small model sufficient for most languages
- **GPU acceleration**: Provides 3-5x speedup over CPU

**Example Commands**:
```bash
# CPU-only (slower but no GPU required)
whisper audio.mp3 --model base.en --device cpu

# GPU-accelerated (NVIDIA CUDA)
whisper audio.mp3 --model small.en --device cuda

# Faster-whisper (recommended, 2-3x faster)
pip install faster-whisper
faster-whisper audio.mp3 --model small.en --device cuda --compute_type int8
```

---

### Language Model: Llama 3.x

> **Models**: https://huggingface.co/meta-llama  
> **Framework**: llama.cpp (C++), Ollama (Docker), vLLM (Python)

| Model | Parameters | Context | Size (FP16) | Size (Q4) | RAM (CPU) | VRAM (GPU) | MMLU† | Speed‡ |
|-------|------------|---------|-------------|-----------|-----------|------------|-------|--------|
| **Llama 3.2 1B** | 1.2B | 128K | 2.5 GB | 700 MB | 4 GB | 2 GB | 58% | ~80 tok/s |
| **Llama 3.2 3B** | 3.2B | 128K | 6.5 GB | 2 GB | 8 GB | 4 GB | 63% | ~50 tok/s |
| **Llama 3.1 8B** | 8.0B | 128K | 16 GB | 5 GB | 16 GB | 8 GB | 69% | ~30 tok/s |
| **Llama 3.1 70B** | 70B | 128K | 140 GB | 40 GB | 128 GB | 48 GB (2x24) | 79% | ~10 tok/s |
| **Llama 3.1 405B** | 405B | 128K | 810 GB | 230 GB | 512 GB | 200+ GB | 88% | ~3 tok/s |

**† MMLU**: Massive Multitask Language Understanding (higher is better, GPT-4 ~86%)  
**‡ Speed**: Tokens per second on RTX 3060 with Q4 quantization

**Quantization Options**:
- **FP16**: Full precision, best quality, 2x size
- **Q8**: 8-bit quantization, minimal quality loss, ~50% size
- **Q4**: 4-bit quantization, slight quality loss, ~25% size
- **Q2**: 2-bit quantization, noticeable quality loss, ~12% size

**Recommendations**:
- **Budget (8GB RAM)**: Llama 3.2 1B (Q4) for quick responses
- **Standard (16GB RAM)**: Llama 3.2 3B (Q4) for general assistant
- **Performance (32GB RAM)**: Llama 3.1 8B (Q4) for advanced reasoning
- **High-End (64GB+ RAM)**: Llama 3.1 70B (Q4) for expert-level tasks
- **Context length**: 128K tokens = ~100K words (entire novels)

**Example Commands (llama.cpp)**:
```bash
# Download model
wget https://huggingface.co/meta-llama/Llama-3.2-3B-Instruct-GGUF/resolve/main/llama-3.2-3b-instruct-q4_k_m.gguf

# Run on CPU (4 threads)
./llama-cli -m llama-3.2-3b-instruct-q4_k_m.gguf -t 4 -p "Hello, how are you?"

# Run on GPU (NVIDIA CUDA, offload 32 layers)
./llama-cli -m llama-3.2-3b-instruct-q4_k_m.gguf -ngl 32 -p "Hello, how are you?"

# Interactive chat mode
./llama-cli -m llama-3.2-3b-instruct-q4_k_m.gguf -ngl 32 -cnv
```

**Example Commands (Ollama - easiest)**:
```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Run model (auto-downloads)
ollama run llama3.2:1b
ollama run llama3.2:3b
ollama run llama3.1:8b

# API server (localhost:11434)
ollama serve
```

---

### Text-to-Speech: Coqui TTS

> **Models**: https://github.com/coqui-ai/TTS  
> **Framework**: Coqui TTS (Python)

| Model | Type | Size | RAM | VRAM | Quality† | Speed‡ | Languages | Voice Cloning |
|-------|------|------|-----|------|----------|--------|-----------|---------------|
| **VITS Fast** | Single-speaker | 50 MB | 1 GB | N/A | 3.5/5 | ~5x RT | English | No |
| **VITS Quality** | Single-speaker | 200 MB | 2 GB | 1 GB | 4.2/5 | ~2x RT | English | No |
| **VITS Multi** | Multi-speaker | 300 MB | 2 GB | 1 GB | 4.0/5 | ~2x RT | English | No |
| **YourTTS** | Zero-shot | 500 MB | 3 GB | 2 GB | 4.3/5 | ~1x RT | Multilingual | Yes (5s sample) |
| **XTTS v2** | Zero-shot | 2 GB | 4 GB | 4 GB | 4.8/5 | ~1x RT | Multilingual | Yes (3s sample) |

**† Quality**: Mean Opinion Score (MOS) on subjective listening tests (5 = human-like)  
**‡ Speed**: Relative to real-time (5x RT = generate 1s audio in 0.2s)

**Voice Cloning**:
- **YourTTS**: Requires 5-10 seconds of reference audio
- **XTTS v2**: Requires only 3-6 seconds, higher quality
- **Use case**: Clone user's voice or create custom assistant voice

**Recommendations**:
- **Low latency**: VITS Fast (200ms for short sentences)
- **Best quality (pre-trained)**: VITS Quality
- **Voice cloning**: XTTS v2 (state-of-the-art)
- **Multilingual**: XTTS v2 supports 17 languages

**Example Commands**:
```bash
# Install Coqui TTS
pip install TTS

# List available models
tts --list_models

# Generate speech (VITS Fast)
tts --text "Hello, I am Jarvis" --model_name tts_models/en/ljspeech/vits --out_path output.wav

# Generate speech with voice cloning (XTTS v2)
tts --text "Hello, I am Jarvis" \
    --model_name tts_models/multilingual/multi-dataset/xtts_v2 \
    --speaker_wav reference_voice.wav \
    --out_path output.wav \
    --language_idx en
```

---

## Recommended Configurations

### Configuration A: Budget Setup ($600-800)

**Hardware**:
- **CPU**: Intel i5-12400F (6C/12T @ 4.4 GHz) - $150
- **RAM**: 16 GB DDR4-3200 - $50
- **GPU**: RTX 3050 8GB - $250
- **Storage**: 500 GB NVMe Gen3 - $40
- **Motherboard + PSU + Case**: $200

**AI Models**:
- **STT**: Whisper base.en (150 MB, GPU-accelerated)
- **LLM**: Llama 3.2 3B Q4 (2 GB)
- **TTS**: VITS Quality (200 MB)

**Performance**:
- STT latency: <1s for 10s audio
- LLM latency: ~500ms for short responses
- TTS latency: <500ms for short sentences
- Concurrent: Can run all models simultaneously

**Use Cases**: Personal assistant, voice commands, basic automation

---

### Configuration B: Standard Setup ($1200-1500)

**Hardware**:
- **CPU**: AMD Ryzen 7 5700X (8C/16T @ 4.6 GHz) - $200
- **RAM**: 32 GB DDR4-3600 - $100
- **GPU**: RTX 4060 Ti 16GB - $500
- **Storage**: 1 TB NVMe Gen4 - $80
- **Motherboard + PSU + Case**: $300

**AI Models**:
- **STT**: Whisper small.en (500 MB, GPU-accelerated)
- **LLM**: Llama 3.1 8B Q4 (5 GB)
- **TTS**: XTTS v2 (2 GB)

**Performance**:
- STT latency: <500ms for 10s audio
- LLM latency: ~300ms for short responses (≤128 tokens)
- TTS latency: <1s for short sentences with voice cloning
- Concurrent: Smooth multi-model operation

**Use Cases**: Advanced assistant, code generation, meeting transcription, voice cloning

---

### Configuration C: High-End Setup ($3000-4000)

**Hardware**:
- **CPU**: Intel i9-14900K (24C/32T @ 6.0 GHz) - $600
- **RAM**: 64 GB DDR5-6000 - $300
- **GPU**: RTX 4090 24GB - $1800
- **Storage**: 2 TB NVMe Gen4 RAID - $300
- **Motherboard + PSU + Case**: $500

**AI Models**:
- **STT**: Whisper large-v3 (3 GB, GPU-accelerated)
- **LLM**: Llama 3.1 70B Q4 (40 GB)
- **TTS**: XTTS v2 (2 GB)

**Performance**:
- STT latency: <200ms for 10s audio
- LLM latency: ~100ms for short responses, ~1s for long responses (≤512 tokens)
- TTS latency: <500ms for any sentence with voice cloning
- Concurrent: Can run multiple models + multiple agents

**Use Cases**: Multi-user deployment, real-time translation, large context reasoning (128K tokens), production assistant

---

## Performance Benchmarks

### Whisper Inference Speed (10s audio clip)

| Model | CPU (i5-12400F) | RTX 3050 | RTX 4060 Ti | RTX 4090 |
|-------|-----------------|----------|-------------|----------|
| tiny.en | 0.8s | 0.3s | 0.2s | 0.1s |
| base.en | 1.2s | 0.5s | 0.3s | 0.15s |
| small.en | 2.5s | 0.9s | 0.6s | 0.3s |
| medium.en | 8.0s | 2.5s | 1.5s | 0.8s |
| large-v3 | 20.0s | 5.0s | 3.0s | 1.5s |

---

### Llama Inference Speed (100-token response)

| Model | CPU (Ryzen 7) | RTX 3050 | RTX 4060 Ti | RTX 4090 |
|-------|---------------|----------|-------------|----------|
| 1B Q4 | 1.2s | 0.8s | 0.5s | 0.3s |
| 3B Q4 | 2.5s | 1.5s | 1.0s | 0.5s |
| 8B Q4 | 8.0s | 4.0s | 2.5s | 1.2s |
| 70B Q4 | OOM | OOM | 12.0s | 6.0s |

---

### XTTS v2 Inference Speed (Short sentence: "Hello, how are you today?")

| Hardware | CPU | GPU | Latency |
|----------|-----|-----|---------|
| i5-12400F | ✓ | - | 3.5s |
| Ryzen 7 5700X | ✓ | - | 2.8s |
| RTX 3050 | - | ✓ | 1.2s |
| RTX 4060 Ti | - | ✓ | 0.8s |
| RTX 4090 | - | ✓ | 0.4s |

---

## Optimization Tips

### 1. GPU Memory Optimization
```bash
# Use quantization to reduce VRAM usage
# Q8: ~50% VRAM, minimal quality loss
# Q4: ~75% VRAM, slight quality loss

# Example: Run Llama 8B on 8GB GPU (instead of 16GB)
./llama-cli -m llama-3.1-8b-q4_k_m.gguf -ngl 32

# Offload only some layers to GPU if VRAM limited
./llama-cli -m model.gguf -ngl 20  # 20 layers on GPU, rest on CPU
```

### 2. CPU Optimization
```bash
# Use all CPU cores for CPU-only inference
./llama-cli -m model.gguf -t $(nproc)

# Enable AVX2/AVX512 instructions (compile from source)
cmake -DLLAMA_AVX2=ON -DLLAMA_AVX512=ON ..
```

### 3. Mixed Precision
```python
# Use FP16 or BF16 for 2x speedup with minimal quality loss (requires GPU)
import torch
model = model.half()  # FP16

# Or use INT8 quantization (requires quantization-aware training)
model = torch.quantization.quantize_dynamic(model, {torch.nn.Linear}, dtype=torch.qint8)
```

### 4. Model Caching
```bash
# Pre-load models to avoid cold start latency
# Keep models in RAM/VRAM for instant inference

# Example: Ollama keeps model in memory for 5 minutes after last use
ollama run llama3.2:3b --keepalive 300
```

### 5. Batch Processing
```python
# Process multiple requests in parallel (throughput optimization)
# Trade latency for throughput

# Example: vLLM for high-throughput serving
from vllm import LLM, SamplingParams

llm = LLM(model="meta-llama/Llama-3.2-3B", tensor_parallel_size=1)
prompts = ["Hello", "How are you?", "What's the weather?"]
outputs = llm.generate(prompts, SamplingParams(temperature=0.8, top_p=0.95))
```

---

## Monitoring & Profiling

### GPU Monitoring
```bash
# NVIDIA
nvidia-smi -l 1  # Update every 1 second
nvidia-smi dmon -s u  # Monitor utilization

# AMD
rocm-smi -a
```

### RAM Monitoring
```bash
# Linux
free -h
htop

# macOS
vm_stat
top

# Windows
taskmgr.exe
Get-Counter '\Memory\Available MBytes'
```

### Model Performance Profiling
```python
# Profile inference time
import time

start = time.time()
output = model.generate(prompt)
latency = time.time() - start

print(f"Latency: {latency*1000:.0f}ms")
print(f"Tokens: {len(output)}")
print(f"Tokens/sec: {len(output)/latency:.1f}")
```

---

## Troubleshooting

### Issue: Out of Memory (OOM)

**Solutions**:
1. Use smaller model (e.g., 3B instead of 8B)
2. Use more aggressive quantization (Q4 or Q2)
3. Reduce context length (`--ctx-size 2048`)
4. Enable CPU offloading (`-ngl 20` instead of `-ngl 32`)
5. Add swap space (Linux: `sudo fallocate -l 8G /swapfile`)

### Issue: Slow Inference

**Solutions**:
1. Enable GPU acceleration (check CUDA/ROCm installation)
2. Use quantized models (Q4 or Q8)
3. Reduce batch size
4. Enable flash attention (`--flash-attn`)
5. Use faster framework (llama.cpp faster than HuggingFace Transformers)

### Issue: Poor Quality

**Solutions**:
1. Use larger model (small → medium → large)
2. Use less aggressive quantization (Q2 → Q4 → Q8 → FP16)
3. Adjust sampling parameters (temperature, top_p, top_k)
4. Use fine-tuned model for specific task
5. Increase context length for long-form generation

---

## Future Considerations

### Phase 3: Distributed Inference
- Model sharding across multiple GPUs
- Pipeline parallelism (different layers on different GPUs)
- Tensor parallelism (same layer split across GPUs)
- Use case: Run Llama 70B FP16 on 2x RTX 4090 (2x 24GB = 48GB)

### Phase 4: Edge Deployment
- TinyLlama (1.1B parameters, 500MB, runs on Raspberry Pi)
- Whisper tiny (39M parameters, 75MB, runs on Android)
- On-device inference for privacy and low latency

### Phase 5: Model Fine-Tuning
- Fine-tune Llama on custom dataset (requires training GPU + time)
- Fine-tune Whisper for accent/domain-specific STT
- Fine-tune XTTS v2 for custom voices

---

## Resources

### Official Documentation
- **Whisper**: https://github.com/openai/whisper
- **Llama**: https://github.com/meta-llama/llama
- **Coqui TTS**: https://github.com/coqui-ai/TTS
- **llama.cpp**: https://github.com/ggerganov/llama.cpp
- **Ollama**: https://ollama.com/
- **vLLM**: https://docs.vllm.ai/

### Model Repositories
- **Hugging Face**: https://huggingface.co/models
- **Ollama Library**: https://ollama.com/library
- **GGUF Models**: https://huggingface.co/models?library=gguf

### Benchmarking Tools
- **llama.cpp bench**: `./llama-bench -m model.gguf`
- **MLPerf**: https://mlcommons.org/benchmarks/inference/
- **Open LLM Leaderboard**: https://huggingface.co/spaces/HuggingFaceH4/open_llm_leaderboard

---

**Last Updated**: November 5, 2025  
**Next Review**: Phase 3 planning (local AI model integration)
