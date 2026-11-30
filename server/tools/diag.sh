#!/bin/bash
# تشخيص (قراية بس): حالة مواعيد السيرفر وآخر سجلات
gcloud auth activate-service-account --key-file="$GOOGLE_APPLICATION_CREDENTIALS" --quiet >/dev/null 2>&1
echo "== scheduler"; gcloud scheduler jobs list --project almoallem-system --location europe-west1 --format="table(name.basename(),state,lastAttemptTime,status.code,status.message)" 2>&1
for f in tick smartnotif; do echo "== logs $f"; gcloud logging read "resource.type=\"cloud_run_revision\" AND resource.labels.service_name=\"$f\" AND (severity>=WARNING OR httpRequest.status>=400)" --project almoallem-system --limit 6 --freshness=1h --format="value(timestamp,severity,httpRequest.status,textPayload)" 2>&1 | cut -c1-250; done
echo "== scheduler logs"; gcloud logging read 'resource.type="cloud_scheduler_job"' --project almoallem-system --limit 6 --freshness=1h --format="value(timestamp,severity,jsonPayload.status,jsonPayload.jobName)" 2>&1 | cut -c1-250
