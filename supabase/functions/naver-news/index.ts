import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const ALLOWED_ORIGIN = "https://mysticstudiolab.github.io";

const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "허용되지 않은 메서드입니다." }, 405);
  }

  let keyword: unknown;
  try {
    const body = await req.json();
    keyword = body?.keyword;
  } catch {
    return jsonResponse({ error: "keyword가 필요합니다." }, 400);
  }

  if (typeof keyword !== "string" || keyword.trim() === "") {
    return jsonResponse({ error: "keyword가 필요합니다." }, 400);
  }

  const clientId = Deno.env.get("NAVER_CLIENT_ID");
  const clientSecret = Deno.env.get("NAVER_CLIENT_SECRET");

  if (!clientId || !clientSecret) {
    return jsonResponse({ error: "서버에 네이버 API 인증 정보가 설정되지 않았습니다." }, 500);
  }

  const naverUrl = new URL("https://openapi.naver.com/v1/search/news.json");
  naverUrl.searchParams.set("query", keyword);
  naverUrl.searchParams.set("display", "5");
  naverUrl.searchParams.set("sort", "date");

  try {
    const naverRes = await fetch(naverUrl, {
      headers: {
        "X-Naver-Client-Id": clientId,
        "X-Naver-Client-Secret": clientSecret,
      },
    });

    if (!naverRes.ok) {
      return jsonResponse({ error: "네이버 뉴스 API 호출에 실패했습니다." }, 500);
    }

    const data = await naverRes.json();
    return jsonResponse(data, 200);
  } catch {
    return jsonResponse({ error: "네이버 뉴스 API 호출에 실패했습니다." }, 500);
  }
});
