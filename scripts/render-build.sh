#!/usr/bin/env bash
set -o errexit

echo "Installing and building React frontend..."
npm --prefix client install
npm --prefix client run build

echo "Installing Python backend dependencies..."
pip install -r backend/requirements.txt

echo "Collecting static files..."
DB_ENGINE=django.db.backends.sqlite3 \
SQLITE_DB_PATH=:memory: \
DJANGO_SECRET_KEY="${DJANGO_SECRET_KEY:-build-only-placeholder}" \
python backend/manage.py collectstatic --noinput
