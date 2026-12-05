// // import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// // const MAX_DIFF_CENTS = 500; // 5.00 JOD tolerance

// // const corsHeaders = {
// //   "Access-Control-Allow-Origin": "*",
// //   "Access-Control-Allow-Headers":
// //     "authorization, x-client-info, apikey, content-type",
// // };

// // function redactSensitiveText(text: string | null | undefined): string {
// //   if (!text) return "";
// //   let out = text;

// //   // 10-digit national IDs (e.g. Jordanian national ID)
// //   out = out.replace(/\b\d{10}\b/g, "[REDACTED_ID]");

// //   // Phone numbers (e.g. 079xxxxxxx, +9627xxxxxxxx, 009627xxxxxxxx)
// //   out = out.replace(
// //     /(?:\+?962|00962|0)7[789]\d[\s-]?\d{3}[\s-]?\d{3,4}\b/g,
// //     "[REDACTED_PHONE]",
// //   );

// //   // IBAN / long account or card numbers (13+ digits or IBAN format)
// //   out = out.replace(/\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/gi, "[REDACTED_ACCOUNT]");
// //   out = out.replace(/\b(?:\d[\s-]?){13,19}\b/g, "[REDACTED_CARD]");

// //   // Detailed street/apartment/building address lines if explicit
// //   out = out.replace(
// //     /(?:حي|شارع|عمارة|بناية|شقة|طابق|منزل|ص\.?\s*ب\.?)[^\n,.]{3,40}/gi,
// //     "[REDACTED_ADDRESS]",
// //   );

// //   return out.trim();
// // }

// // function keepFirstNameOnly(fullName: string | null | undefined): string | null {
// //   if (!fullName) return null;
// //   const parts = fullName.trim().split(/\s+/).filter(Boolean);
// //   return parts.length ? parts[0] : null;
// // }

// // async function analyzeWithGemini(
// //   base64Data: string,
// //   mimeType: string,
// //   apiKey: string,
// // ) {
// //   const prompt = `
// // You are a strict bill verification and redaction assistant.
// // Inspect this bill image/document and return ONLY a valid JSON object (no markdown, no explanation) with:
// // {
// //   "extracted_amount_jod": number | null,
// //   "full_name_found": string | null,
// //   "sensitive_items": [
// //     {
// //       "label": "national_id" | "address" | "phone" | "full_name" | "other_sensitive",
// //       "value": "exact text if visible",
// //       "box_2d": [ymin, xmin, ymax, xmax]
// //     }
// //   ]
// // }
// // Notes:
// // - box_2d coordinates are normalized 0 to 1000 integers [ymin, xmin, ymax, xmax] around sensitive areas to blackout: national ID, detailed home address, phone number, full name (keep first name only), and any sensitive account/ID numbers.
// // - Do NOT put biller name, bill reference number, or total amount in sensitive_items.
// // - extracted_amount_jod should be the total bill amount in JOD as a number (e.g. 42.80), or null if unreadable.
// // `;

// //   const response = await fetch(
// //     `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
// //     {
// //       method: "POST",
// //       headers: { "Content-Type": "application/json" },
// //       body: JSON.stringify({
// //         contents: [
// //           {
// //             role: "user",
// //             parts: [
// //               { text: prompt },
// //               {
// //                 inline_data: {
// //                   mime_type: mimeType,
// //                   data: base64Data,
// //                 },
// //               },
// //             ],
// //           },
// //         ],
// //         generationConfig: {
// //           temperature: 0.1,
// //           responseMimeType: "application/json",
// //         },
// //       }),
// //     },
// //   );

// //   if (!response.ok) {
// //     const errText = await response.text();
// //     throw new Error(`Gemini OCR error: ${response.status} ${errText}`);
// //   }

// //   const json = await response.json();
// //   const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
// //   return JSON.parse(rawText);
// // }

// // Deno.serve(async (req) => {
// //   if (req.method === "OPTIONS") {
// //     return new Response("ok", { headers: corsHeaders });
// //   }

// //   try {
// //     const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
// //     const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
// //     const geminiKey = Deno.env.get("GEMINI_API_KEY");

// //     const supabase = createClient(supabaseUrl, serviceKey);
// //     const { billId, proofPath } = await req.json();

// //     if (!billId) {
// //       return new Response(JSON.stringify({ error: "billId is required" }), {
// //         status: 400,
// //         headers: { ...corsHeaders, "Content-Type": "application/json" },
// //       });
// //     }

// //     const { data: bill, error: billErr } = await supabase
// //       .from("bills")
// //       .select("*")
// //       .eq("id", billId)
// //       .maybeSingle();

// //     if (billErr || !bill) {
// //       return new Response(JSON.stringify({ error: "Bill not found" }), {
// //         status: 404,
// //         headers: { ...corsHeaders, "Content-Type": "application/json" },
// //       });
// //     }

// //     // Redact sensitive details in text fields (bio & story)
// //     const cleanBio = redactSensitiveText(bill.bio).slice(0, 40) || bill.bio;
// //     const cleanStory = redactSensitiveText(bill.story).slice(0, 1000);

// //     let amountMismatchTooLarge = false;
// //     let diffCents: number | null = null;
// //     let extractedCents: number | null = null;
// //     let firstNameOnly: string | null = null;
// //     let boxes: unknown[] = [];

// //     const targetPath = proofPath || bill.proof_path;

// //     if (targetPath && geminiKey) {
// //       const { data: fileBlob, error: dlErr } = await supabase.storage
// //         .from("bill-proofs")
// //         .download(targetPath);

// //       if (!dlErr && fileBlob) {
// //         const arrayBuf = await fileBlob.arrayBuffer();
// //         const bytes = new Uint8Array(arrayBuf);
// //         let binary = "";
// //         for (let i = 0; i < bytes.length; i++) {
// //           binary += String.fromCharCode(bytes[i]);
// //         }
// //         const base64Data = btoa(binary);
// //         const mimeType =
// //           fileBlob.type ||
// //           (targetPath.endsWith(".pdf") ? "application/pdf" : "image/jpeg");

// //         const analysis = await analyzeWithGemini(
// //           base64Data,
// //           mimeType,
// //           geminiKey,
// //         );
// //         firstNameOnly = keepFirstNameOnly(analysis?.full_name_found);
// //         boxes = Array.isArray(analysis?.sensitive_items)
// //           ? analysis.sensitive_items
// //           : [];

// //         if (
// //           typeof analysis?.extracted_amount_jod === "number" &&
// //           Number.isFinite(analysis.extracted_amount_jod)
// //         ) {
// //           extractedCents = Math.round(analysis.extracted_amount_jod * 100);
// //           diffCents = Math.abs(extractedCents - Number(bill.amount_cents));

// //           // Reject / block publishing if difference is more than 5 JOD (500 cents)
// //           if (diffCents > MAX_DIFF_CENTS) {
// //             amountMismatchTooLarge = true;
// //           }
// //         }
// //       }
// //     }

// //     // Keep bill non-published if amount difference exceeds 5 JOD; otherwise keep in pending_review for approval
// //     const nextStatus = amountMismatchTooLarge ? "rejected" : "pending_review";

// //     const { data: updatedBill, error: updateErr } = await supabase
// //       .from("bills")
// //       .update({
// //         bio: cleanBio,
// //         story: cleanStory,
// //         status: nextStatus,
// //       })
// //       .eq("id", bill.id)
// //       .select("*")
// //       .single();

// //     if (updateErr) throw updateErr;

// //     return new Response(
// //       JSON.stringify({
// //         ok: true,
// //         bill: updatedBill,
// //         verification: {
// //           billAmountCents: bill.amount_cents,
// //           extractedCents,
// //           diffCents,
// //           maxAllowedDiffCents: MAX_DIFF_CENTS,
// //           amountMismatchTooLarge,
// //           firstNameOnly,
// //           redactionBoxesCount: boxes.length,
// //         },
// //       }),
// //       {
// //         status: 200,
// //         headers: { ...corsHeaders, "Content-Type": "application/json" },
// //       },
// //     );
// //   } catch (err) {
// //     return new Response(
// //       JSON.stringify({
// //         error: err instanceof Error ? err.message : "Unexpected error",
// //       }),
// //       {
// //         status: 500,
// //         headers: { ...corsHeaders, "Content-Type": "application/json" },
// //       },
// //     );
// //   }
// // });
// import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
// import { Image } from "https://deno.land/x/imagescript@1.3.0/mod.ts";

// const MAX_DIFF_CENTS = 500; // 5.00 JOD tolerance

// const corsHeaders = {
//   "Access-Control-Allow-Origin": "*",
//   "Access-Control-Allow-Headers":
//     "authorization, x-client-info, apikey, content-type",
// };

// type SensitiveItem = {
//   label?: string;
//   value?: string;
//   box_2d?: [number, number, number, number];
// };

// function uint8ToBase64(bytes: Uint8Array): string {
//   const chunkSize = 0x8000;
//   let result = "";
//   for (let i = 0; i < bytes.length; i += chunkSize) {
//     const chunk = bytes.subarray(i, i + chunkSize);
//     result += String.fromCharCode(...chunk);
//   }
//   return btoa(result);
// }

// function redactSensitiveText(text: string | null | undefined): string {
//   if (!text) return "";
//   let out = text;

//   out = out.replace(/\b\d{10}\b/g, "[REDACTED_ID]");
//   out = out.replace(
//     /(?:\+?962|00962|0)7[789]\d[\s-]?\d{3}[\s-]?\d{3,4}\b/g,
//     "[REDACTED_PHONE]",
//   );
//   out = out.replace(/\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/gi, "[REDACTED_ACCOUNT]");
//   out = out.replace(/\b(?:\d[\s-]?){13,19}\b/g, "[REDACTED_CARD]");
//   out = out.replace(
//     /(?:حي|شارع|عمارة|بناية|شقة|طابق|منزل|ص\.?\s*ب\.?)[^\n,.]{3,40}/gi,
//     "[REDACTED_ADDRESS]",
//   );

//   return out.trim();
// }

// function keepFirstNameOnly(fullName: string | null | undefined): string | null {
//   if (!fullName) return null;
//   const parts = fullName.trim().split(/\s+/).filter(Boolean);
//   return parts.length ? parts[0] : null;
// }

// async function analyzeWithGemini(
//   base64Data: string,
//   mimeType: string,
//   apiKey: string,
// ) {
//   const prompt = `
// You are a strict bill verification and redaction assistant.
// Inspect this bill image/document and return ONLY a valid JSON object (no markdown, no explanation):
// {
//   "extracted_amount_jod": number | null,
//   "full_name_found": string | null,
//   "sensitive_items": [
//     {
//       "label": "national_id" | "address" | "phone" | "full_name" | "other_sensitive",
//       "value": "exact text if visible",
//       "box_2d": [ymin, xmin, ymax, xmax]
//     }
//   ]
// }
// Rules:
// - box_2d must be integers in range 0..1000: [ymin, xmin, ymax, xmax].
// - Blackout sensitive items: national ID, detailed home address, phone number, full name (or surname/rest of name if only first name should stay), and account/card/ID numbers.
// - Do NOT put biller name, bill reference number, or total amount in sensitive_items.
// - extracted_amount_jod: total bill amount in JOD as a number (e.g. 42.80), or null if unreadable.
// `;

//   const response = await fetch(
//     `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
//     {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({
//         contents: [
//           {
//             role: "user",
//             parts: [
//               { text: prompt },
//               {
//                 inline_data: {
//                   mime_type: mimeType,
//                   data: base64Data,
//                 },
//               },
//             ],
//           },
//         ],
//         generationConfig: {
//           temperature: 0.1,
//           responseMimeType: "application/json",
//         },
//       }),
//     },
//   );

//   if (!response.ok) {
//     const errText = await response.text();
//     throw new Error(`Gemini OCR error: ${response.status} ${errText}`);
//   }

//   const json = await response.json();
//   const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
//   return JSON.parse(rawText);
// }

// async function blackoutImageBoxes(
//   imageBytes: Uint8Array,
//   items: SensitiveItem[],
// ): Promise<Uint8Array> {
//   const img = await Image.decode(imageBytes);
//   const w = img.width;
//   const h = img.height;
//   const solidBlack = 0x000000ff;

//   for (const item of items) {
//     const box = item?.box_2d;
//     if (!Array.isArray(box) || box.length !== 4) continue;

//     const [ymin, xmin, ymax, xmax] = box.map((n) => Number(n));
//     if (![ymin, xmin, ymax, xmax].every(Number.isFinite)) continue;

//     const x0 = Math.max(0, Math.floor(((xmin - 4) / 1000) * w));
//     const y0 = Math.max(0, Math.floor(((ymin - 4) / 1000) * h));
//     const x1 = Math.min(w, Math.ceil(((xmax + 4) / 1000) * w));
//     const y1 = Math.min(h, Math.ceil(((ymax + 4) / 1000) * h));

//     const boxW = x1 - x0;
//     const boxH = y1 - y0;
//     if (boxW <= 0 || boxH <= 0) continue;

//     img.drawBox(x0, y0, boxW, boxH, solidBlack);
//   }

//   return await img.encodeJPEG(85);
// }

// Deno.serve(async (req) => {
//   if (req.method === "OPTIONS") {
//     return new Response("ok", { headers: corsHeaders });
//   }

//   try {
//     const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
//     const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
//     const geminiKey = Deno.env.get("GEMINI_API_KEY");

//     const supabase = createClient(supabaseUrl, serviceKey);
//     const { billId, proofPath } = await req.json();

//     if (!billId) {
//       return new Response(JSON.stringify({ error: "billId is required" }), {
//         status: 400,
//         headers: { ...corsHeaders, "Content-Type": "application/json" },
//       });
//     }

//     const { data: bill, error: billErr } = await supabase
//       .from("bills")
//       .select("*")
//       .eq("id", billId)
//       .maybeSingle();

//     if (billErr || !bill) {
//       return new Response(JSON.stringify({ error: "Bill not found" }), {
//         status: 404,
//         headers: { ...corsHeaders, "Content-Type": "application/json" },
//       });
//     }

//     const cleanBio = redactSensitiveText(bill.bio).slice(0, 40) || bill.bio;
//     const cleanStory = redactSensitiveText(bill.story).slice(0, 1000);

//     let amountMismatchTooLarge = false;
//     let diffCents: number | null = null;
//     let extractedCents: number | null = null;
//     let firstNameOnly: string | null = null;
//     let items: SensitiveItem[] = [];
//     let finalProofPath: string | null = proofPath || bill.proof_path || null;
//     let imageRedacted = false;

//     const debug: Record<string, unknown> = {
//       hasGeminiKey: Boolean(geminiKey),
//       initialProofPath: finalProofPath,
//       downloadError: null,
//       geminiError: null,
//       redactionError: null,
//       uploadError: null,
//     };

//     if (finalProofPath && geminiKey) {
//       const { data: fileBlob, error: dlErr } = await supabase.storage
//         .from("bill-proofs")
//         .download(finalProofPath);

//       if (dlErr || !fileBlob) {
//         debug.downloadError = dlErr?.message || "Empty file blob";
//       } else {
//         const arrayBuf = await fileBlob.arrayBuffer();
//         const bytes = new Uint8Array(arrayBuf);
//         const base64Data = uint8ToBase64(bytes);
//         const mimeType =
//           fileBlob.type && fileBlob.type !== "application/octet-stream"
//             ? fileBlob.type
//             : finalProofPath.toLowerCase().endsWith(".pdf")
//               ? "application/pdf"
//               : finalProofPath.toLowerCase().endsWith(".png")
//                 ? "image/png"
//                 : "image/jpeg";

//         try {
//           const analysis = await analyzeWithGemini(
//             base64Data,
//             mimeType,
//             geminiKey,
//           );
//           firstNameOnly = keepFirstNameOnly(analysis?.full_name_found);
//           items = Array.isArray(analysis?.sensitive_items)
//             ? analysis.sensitive_items
//             : [];

//           if (
//             typeof analysis?.extracted_amount_jod === "number" &&
//             Number.isFinite(analysis.extracted_amount_jod)
//           ) {
//             extractedCents = Math.round(analysis.extracted_amount_jod * 100);
//             diffCents = Math.abs(extractedCents - Number(bill.amount_cents));
//             if (diffCents > MAX_DIFF_CENTS) {
//               amountMismatchTooLarge = true;
//             }
//           }
//         } catch (gemErr) {
//           debug.geminiError =
//             gemErr instanceof Error ? gemErr.message : String(gemErr);
//         }

//         if (!mimeType.includes("pdf") && items.length > 0) {
//           let redactedJpeg: Uint8Array | null = null;
//           try {
//             redactedJpeg = await blackoutImageBoxes(bytes, items);
//           } catch (redErr) {
//             debug.redactionError =
//               redErr instanceof Error ? redErr.message : String(redErr);
//           }

//           if (redactedJpeg) {
//             const redactedPath = `redacted/${bill.requester_id}/${bill.id}.jpg`;
//             const { error: upErr } = await supabase.storage
//               .from("bill-proofs")
//               .upload(redactedPath, redactedJpeg, {
//                 contentType: "image/jpeg",
//                 upsert: true,
//               });

//             if (upErr) {
//               debug.uploadError = upErr.message;
//             } else {
//               finalProofPath = redactedPath;
//               imageRedacted = true;
//             }
//           }
//         }
//       }
//     }

//     const nextStatus = amountMismatchTooLarge ? "rejected" : "pending_review";

//     const { data: updatedBill, error: updateErr } = await supabase
//       .from("bills")
//       .update({
//         bio: cleanBio,
//         story: cleanStory,
//         proof_path: finalProofPath,
//         ...(imageRedacted ? { proof_kind: "image" } : {}),
//         status: nextStatus,
//       })
//       .eq("id", bill.id)
//       .select("*")
//       .single();

//     if (updateErr) throw updateErr;

//     return new Response(
//       JSON.stringify({
//         ok: true,
//         bill: updatedBill,
//         verification: {
//           billAmountCents: bill.amount_cents,
//           extractedCents,
//           diffCents,
//           maxAllowedDiffCents: MAX_DIFF_CENTS,
//           amountMismatchTooLarge,
//           firstNameOnly,
//           imageRedacted,
//           redactionBoxesCount: items.length,
//         },
//         debug,
//       }),
//       {
//         status: 200,
//         headers: { ...corsHeaders, "Content-Type": "application/json" },
//       },
//     );
//   } catch (err) {
//     return new Response(
//       JSON.stringify({
//         error: err instanceof Error ? err.message : "Unexpected error",
//       }),
//       {
//         status: 500,
//         headers: { ...corsHeaders, "Content-Type": "application/json" },
//       },
//     );
//   }
// });
