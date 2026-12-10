# تشخيص (قراية بس): حالة الفوترة + عدد قراءات/كتابات Firestore بالساعة (آخر 36 ساعة)
P=almoallem-system
gcloud auth activate-service-account --key-file="$GOOGLE_APPLICATION_CREDENTIALS" >/dev/null 2>&1
gcloud config set project $P >/dev/null 2>&1
echo "== billing"; gcloud billing projects describe $P --format="value(billingEnabled,billingAccountName)" 2>&1 | tail -2
T=$(gcloud auth print-access-token)
END=$(date -u +%Y-%m-%dT%H:%M:%SZ); START=$(date -u -d '-36 hours' +%Y-%m-%dT%H:%M:%SZ)
for M in document/read_count document/write_count; do
  echo "== $M (per hour, UTC)"
  curl -s -G -H "Authorization: Bearer $T" "https://monitoring.googleapis.com/v3/projects/$P/timeSeries" \
    --data-urlencode "filter=metric.type=\"firestore.googleapis.com/$M\"" \
    --data-urlencode "interval.startTime=$START" --data-urlencode "interval.endTime=$END" \
    --data-urlencode "aggregation.alignmentPeriod=3600s" --data-urlencode "aggregation.perSeriesAligner=ALIGN_SUM" \
    --data-urlencode "aggregation.crossSeriesReducer=REDUCE_SUM" \
  | python3 -c "import sys,json;d=json.load(sys.stdin);[print(p['interval']['endTime'][5:13], p['value'].get('int64Value')) for s in d.get('timeSeries',[]) for p in s['points']] if 'timeSeries' in d else print(json.dumps(d)[:300])"
done
echo "== quota errors (firestore, last 36h)"
gcloud logging read 'resource.type="audited_resource" AND protoPayload.serviceName="firestore.googleapis.com" AND severity>=ERROR' --freshness=36h --limit=5 --format="value(timestamp,protoPayload.status.message)" 2>&1 | head -5
