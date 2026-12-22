#!/usr/bin/env bash
# Supprime le cluster kind polyvian.
set -euo pipefail
kind delete cluster --name polyvian
