import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")!;
const MANAGER_EMAIL  = "ola@furnituremarketingpros.com";
const FROM_EMAIL     = "SofaOff <notifications@furnituremarketingpros.com>";

const LEAVE_LABELS: Record<string, string> = {
  annual:         "Annual Leave",
  public_holiday: "Public Holiday",
  sick:           "Sick Leave",
  birthday:       "Birthday Leave",
};

interface Payload {
  type: "new_request" | "request_reviewed";
  requesterName: string;
  requesterEmail: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  reason?: string;
  status?: "approved" | "rejected";
  appUrl: string;
}

function baseTemplate(content: string) {
  return `
  <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:520px;margin:0 auto;padding:24px;">
    <div style="background:#1B2A44;padding:18px 24px;border-radius:10px 10px 0 0;display:flex;align-items:center;gap:10px;">
      <span style="font-size:22px;">🛋️</span>
      <span style="color:#fff;font-size:16px;font-weight:700;">SofaOff</span>
    </div>
    <div style="background:#fff;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 10px 10px;padding:28px 24px;">
      ${content}
    </div>
    <p style="color:#94a3b8;font-size:11px;text-align:center;margin-top:16px;">SofaOff — FMP Leave Management</p>
  </div>`;
}

function row(label: string, value: string) {
  return `<tr>
    <td style="padding:5px 0;color:#64748b;font-size:13px;width:110px;">${label}</td>
    <td style="padding:5px 0;font-size:13px;color:#1e293b;">${value}</td>
  </tr>`;
}

serve(async (req) => {
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  try {
    const payload: Payload = await req.json();
    const leaveLabel = LEAVE_LABELS[payload.leaveType] || payload.leaveType;

    let to: string;
    let subject: string;
    let html: string;

    if (payload.type === "new_request") {
      to = MANAGER_EMAIL;
      subject = `New leave request from ${payload.requesterName}`;
      html = baseTemplate(`
        <h2 style="color:#1e293b;font-size:17px;margin:0 0 16px;">New leave request</h2>
        <table style="width:100%;border-collapse:collapse;">
          ${row("From", `<strong>${payload.requesterName}</strong>`)}
          ${row("Type", leaveLabel)}
          ${row("Dates", `${payload.startDate} → ${payload.endDate}`)}
          ${row("Duration", `${payload.days} day${payload.days !== 1 ? "s" : ""}`)}
          ${payload.reason ? row("Reason", payload.reason) : ""}
        </table>
        <a href="${payload.appUrl}" style="display:inline-block;margin-top:20px;padding:10px 20px;background:#F97316;color:#fff;text-decoration:none;border-radius:7px;font-size:13px;font-weight:700;">
          Review request →
        </a>
      `);
    } else {
      to = payload.requesterEmail;
      const approved = payload.status === "approved";
      subject = `Your leave request has been ${payload.status}`;
      html = baseTemplate(`
        <div style="padding:12px 16px;background:${approved ? "#dcfce7" : "#fef2f2"};border-radius:7px;margin-bottom:20px;">
          <span style="font-size:16px;font-weight:700;color:${approved ? "#166534" : "#dc2626"};">
            ${approved ? "✅ Leave approved" : "❌ Leave rejected"}
          </span>
        </div>
        <table style="width:100%;border-collapse:collapse;">
          ${row("Type", leaveLabel)}
          ${row("Dates", `${payload.startDate} → ${payload.endDate}`)}
          ${row("Duration", `${payload.days} day${payload.days !== 1 ? "s" : ""}`)}
        </table>
        <a href="${payload.appUrl}" style="display:inline-block;margin-top:20px;padding:10px 20px;background:#1B2A44;color:#fff;text-decoration:none;border-radius:7px;font-size:13px;font-weight:700;">
          View in SofaOff →
        </a>
      `);
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: FROM_EMAIL, to, subject, html }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("Resend error:", err);
      return new Response(JSON.stringify({ error: err }), { status: 500, headers: cors });
    }

    return new Response(JSON.stringify({ success: true }), { status: 200, headers: cors });
  } catch (err) {
    console.error("Function error:", err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: cors });
  }
});
