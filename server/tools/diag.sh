# تشخيص (قراية بس): حالة حساب الفوترة
gcloud auth activate-service-account --key-file="$GOOGLE_APPLICATION_CREDENTIALS" >/dev/null 2>&1
echo "== account"; gcloud billing accounts describe 01D676-113B9F-75B0F3 --format="value(open,displayName)" 2>&1 | tail -2
echo "== project"; gcloud billing projects describe almoallem-system --format=json 2>&1 | tail -8
echo "== services"; gcloud services list --enabled --project almoallem-system --format="value(config.name)" 2>&1 | grep -E "billing|firestore" 
