# تشخيص (قراية بس): حالة جداول السيرفر بس
gcloud auth activate-service-account --key-file="$GOOGLE_APPLICATION_CREDENTIALS" >/dev/null 2>&1
echo "== scheduler"; gcloud scheduler jobs list --project almoallem-system --location=europe-west1 --format="table(name.basename(),state,lastAttemptTime,status.code)" 2>&1 | tail -6
