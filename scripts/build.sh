#!/bin/bash
set -e

echo "Building Trustora contracts..."
cargo build --release --target wasm32-unknown-unknown

echo "Build complete."
