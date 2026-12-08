---
type: fixed
---

Welcome back. Today we look at serverless functions and why the first request is slow. That first slow request is what people call a cold start. The platform has to download your code, start a runtime and run your initialization before it can answer. In our tests a Node function with a 40 megabyte bundle took about 1.8 seconds on a cold start and 90 milliseconds when warm. Three things made the biggest difference. First, a smaller bundle: cutting it to 6 megabytes brought the cold start down to about 700 milliseconds. Second, moving database connections out of the top level, so they open on first use. Third, provisioned concurrency for the two endpoints users wait on, which removed cold starts there but costs money every hour, so we only use it where latency matters. Pinging functions every five minutes to keep them warm did not work well for us: under load the platform starts new instances anyway, and those start cold. That is it for today.

job_id: 8c1f2e7a-3b4d-4c5e-9f60-1a2b3c4d5e6f
