/**
 * Premium crypto checkout — USDT · Polygon · P2P → 0x6407…40fC.
 * Generates an EIP-681 payment URI, displays a QR + network selector,
 * and verifies on-chain confirmation via the FastAPI backend.
 */

import { useRouter, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import * as WebBrowser from "expo-web-browser";
import QRCode from "react-native-qrcode-svg";

import { AppButton } from "@/src/components/AppButton";
import { PulseDot } from "@/src/components/PulseDot";
import {
  createCheckout,
  createStripeCheckout,
  getStripeStatus,
  verifyPayment,
  type PaymentSessionDTO,
} from "@/src/api";
import { useApp } from "@/src/app-context";
import { useToast } from "@/src/components/Toast";
import { Colors, Radii, Spacing } from "@/src/theme";

const PLANS: { id: "monthly" | "annual" | "lifetime"; price: string; pricePerMo: string }[] = [
  { id: "monthly", price: "$49 USDT", pricePerMo: "per month" },
  { id: "annual", price: "$399 USDT", pricePerMo: "$33.25 / mo · save 32%" },
  { id: "lifetime", price: "$1,499 USDT", pricePerMo: "pay once · own forever" },
];

const PREMIUM_WALLET = "0x64079288D2e7cF7376C5E621CcC265B69eb640fC";

function shortAddress(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-6)}`;
}

export default function CheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ stripe_session_id?: string; status?: string }>();
  const { t, session, setPremium, refreshSession } = useApp();
  const { toast } = useToast();

  const [method, setMethod] = useState<"stripe" | "crypto">("stripe");
  const [plan, setPlan] = useState<"monthly" | "annual" | "lifetime">("annual");
  const [creating, setCreating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [paymentSession, setPaymentSession] = useState<PaymentSessionDTO | null>(null);
  const [remaining, setRemaining] = useState<number>(0);
  const [confirmed, setConfirmed] = useState(false);
  const [stripeOpening, setStripeOpening] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Auto-handle Stripe return: if URL has stripe_session_id, poll status.
  useEffect(() => {
    const sid = params.stripe_session_id;
    if (!sid) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const r = await getStripeStatus(sid);
        if (cancelled) return;
        if (r.paid && r.is_premium) {
          setConfirmed(true);
          setPremium(true);
          toast(t("premium.confirmed"), "premium");
          await refreshSession();
        }
      } catch (e: unknown) {
        toast((e as Error).message, "danger");
      }
    };
    void poll();
    const id = setInterval(poll, 3000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [params.stripe_session_id, refreshSession, setPremium, t, toast]);

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
    },
    [],
  );

  const startStripe = useCallback(async () => {
    if (!session) return;
    setStripeOpening(true);
    try {
      const origin =
        Platform.OS === "web" && typeof window !== "undefined"
          ? window.location.origin
          : process.env.EXPO_PUBLIC_BACKEND_URL ?? "https://ai-exec-hub-4.preview.emergentagent.com";
      const s = await createStripeCheckout(session.userId, plan, origin);
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.location.assign(s.url);
      } else {
        await WebBrowser.openBrowserAsync(s.url);
        // After the browser closes, poll once for confirmation
        const status = await getStripeStatus(s.session_id);
        if (status.paid && status.is_premium) {
          setConfirmed(true);
          setPremium(true);
          toast(t("premium.confirmed"), "premium");
          await refreshSession();
        }
      }
    } catch (e: unknown) {
      toast((e as Error).message, "danger");
    } finally {
      setStripeOpening(false);
    }
  }, [plan, refreshSession, session, setPremium, t, toast]);

  const startCheckout = useCallback(async () => {
    if (!session) return;
    setCreating(true);
    setConfirmed(false);
    try {
      const s = await createCheckout(session.userId, plan);
      setPaymentSession(s);
      const exp = new Date(s.expires_at).getTime();
      const tick = () => {
        const left = Math.max(0, Math.floor((exp - Date.now()) / 1000));
        setRemaining(left);
        if (left === 0 && timerRef.current) clearInterval(timerRef.current);
      };
      tick();
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(tick, 1000);
    } catch (e: unknown) {
      toast((e as Error).message, "danger");
    } finally {
      setCreating(false);
    }
  }, [plan, session, toast]);

  const confirmPayment = useCallback(async () => {
    if (!paymentSession) return;
    setVerifying(true);
    try {
      const res = await verifyPayment(paymentSession.session_id);
      if (res.status === "confirmed") {
        setConfirmed(true);
        setPremium(true);
        toast(t("premium.confirmed"), "premium");
        if (timerRef.current) clearInterval(timerRef.current);
        await refreshSession();
      }
    } catch (e: unknown) {
      toast((e as Error).message, "danger");
    } finally {
      setVerifying(false);
    }
  }, [paymentSession, refreshSession, setPremium, t, toast]);

  const copyAddress = async () => {
    await Clipboard.setStringAsync(PREMIUM_WALLET);
    toast(t("leads.copied"), "success");
  };

  const copyUri = async () => {
    if (!paymentSession) return;
    await Clipboard.setStringAsync(paymentSession.qr_payload);
    toast(t("leads.copied"), "success");
  };

  const expireText = useMemo(() => {
    const min = Math.floor(remaining / 60);
    const sec = remaining % 60;
    return t("premium.expires", { min: String(min), sec: String(sec).padStart(2, "0") });
  }, [remaining, t]);

  const isPremium = !!session?.isPremium || confirmed;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={() => router.back()} testID="checkout-back">
          <Text style={styles.back}>← {t("common.close")}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("premium.title")}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} testID="checkout-scroll">
        <View style={styles.heroCard}>
          <Text style={styles.heroOverline}>EXECUTIVE OS · PREMIUM</Text>
          <Text style={styles.heroTitle}>Bypass the stores.{"\n"}Own your tier.</Text>
          <Text style={styles.heroBody}>{t("premium.subtitle")}</Text>
          <View style={styles.heroPills}>
            <HeroPill text="Polygon · USDT" tone="gold" />
            <HeroPill text="P2P · No store fee" tone="blue" />
            <HeroPill text="AdMob killed at flip" tone="red" />
          </View>
        </View>

        {isPremium ? (
          <View style={styles.confirmedCard}>
            <PulseDot color={Colors.gold} size={10} />
            <Text style={styles.confirmedTitle}>{t("premium.confirmed")}</Text>
            <Text style={styles.confirmedBody}>{t("premium.confirmedBody")}</Text>
            <Text style={styles.confirmedKill}>· {t("premium.killAds")} ·</Text>
            <AppButton
              variant="active"
              label={t("nav.dashboard")}
              full
              onPress={() => router.replace("/(tabs)/dashboard")}
              testID="checkout-back-dashboard"
            />
          </View>
        ) : (
          <>
            <View style={styles.methodRow} testID="payment-method-row">
              <TouchableOpacity
                onPress={() => setMethod("stripe")}
                style={[styles.methodChip, method === "stripe" && styles.methodChipActiveGold]}
                testID="method-stripe"
              >
                <Text style={[styles.methodText, method === "stripe" && { color: Colors.gold }]}>
                  Card · Apple Pay · Google Pay
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setMethod("crypto")}
                style={[styles.methodChip, method === "crypto" && styles.methodChipActiveBlue]}
                testID="method-crypto"
              >
                <Text style={[styles.methodText, method === "crypto" && { color: Colors.blue }]}>
                  Crypto · USDT (Polygon)
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.planList}>
              {PLANS.map((p) => {
                const active = plan === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => setPlan(p.id)}
                    activeOpacity={0.85}
                    style={[
                      styles.planRow,
                      active && {
                        borderColor: Colors.gold,
                        backgroundColor: "rgba(212,175,55,0.06)",
                      },
                    ]}
                    testID={`plan-${p.id}`}
                  >
                    <View
                      style={[
                        styles.planRadio,
                        { borderColor: active ? Colors.gold : Colors.borderStrong },
                        active && { backgroundColor: Colors.gold },
                      ]}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.planTitle,
                          active && { color: Colors.gold },
                        ]}
                      >
                        {t(`premium.${p.id}`)}
                      </Text>
                      <Text style={styles.planMeta}>{p.pricePerMo}</Text>
                    </View>
                    <Text style={styles.planPrice}>{p.price}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {method === "stripe" ? (
              <AppButton
                variant="premium"
                label={
                  stripeOpening
                    ? "Opening Stripe…"
                    : `Pay $${plan === "monthly" ? "49" : plan === "annual" ? "399" : "1499"} with Card · Apple Pay · Google Pay`
                }
                full
                loading={stripeOpening}
                onPress={startStripe}
                testID="checkout-stripe-button"
              />
            ) : !paymentSession ? (
              <AppButton
                variant="premium"
                label={t("premium.upgrade")}
                full
                loading={creating}
                onPress={startCheckout}
                testID="checkout-create-button"
              />
            ) : (
              <View style={styles.invoiceCard}>
                <Text style={styles.invoiceLabel}>{t("premium.scan")}</Text>

                <View style={styles.qrFrame}>
                  <View style={styles.qrInner}>
                    <QRCode
                      value={paymentSession.qr_payload}
                      size={196}
                      color="#0B0B0B"
                      backgroundColor="#FFFFFF"
                    />
                  </View>
                </View>

                <Text style={styles.invoiceExpires}>{expireText}</Text>

                <View style={styles.dataRow}>
                  <Text style={styles.dataKey}>{t("premium.network")}</Text>
                  <Text style={styles.dataValue}>POLYGON · chainId 137</Text>
                </View>
                <View style={styles.dataRow}>
                  <Text style={styles.dataKey}>USDT contract</Text>
                  <Text style={styles.dataValue}>{shortAddress(paymentSession.token_contract)}</Text>
                </View>
                <View style={styles.dataRow}>
                  <Text style={styles.dataKey}>{t("premium.amount")}</Text>
                  <Text style={[styles.dataValue, { color: Colors.gold }]}>
                    {paymentSession.amount_usdt.toFixed(2)} USDT
                  </Text>
                </View>
                <View style={styles.dataRow}>
                  <Text style={styles.dataKey}>{t("premium.wallet")}</Text>
                  <Text style={styles.dataValue}>{shortAddress(paymentSession.wallet_address)}</Text>
                </View>

                <View style={styles.dataActions}>
                  <TouchableOpacity onPress={copyAddress} style={styles.copyBtn} testID="checkout-copy-address">
                    <Text style={styles.copyText}>{t("premium.copyAddress")}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={copyUri} style={styles.copyBtn} testID="checkout-copy-uri">
                    <Text style={styles.copyText}>{t("premium.copyUri")}</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.divider} />

                <AppButton
                  variant="premium"
                  label={verifying ? t("premium.verifying") : t("premium.iPaid")}
                  loading={verifying}
                  full
                  onPress={confirmPayment}
                  testID="checkout-verify-button"
                />

                {verifying && (
                  <View style={styles.verifyingRow}>
                    <ActivityIndicator color={Colors.gold} />
                    <Text style={styles.verifyingText}>
                      Polling Polygon ledger for transfer to recipient…
                    </Text>
                  </View>
                )}
              </View>
            )}
          </>
        )}

        <Text style={styles.legal}>
          Payments settle peer-to-peer on Polygon. We never custody funds. WalletConnect Project ID
          is configured per environment — replace the placeholder before shipping.
        </Text>
        <View style={{ height: Spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function HeroPill({ text, tone }: { text: string; tone: "gold" | "blue" | "red" }) {
  const color = tone === "gold" ? Colors.gold : tone === "blue" ? Colors.blue : Colors.red;
  return (
    <View style={[styles.heroPill, { borderColor: `${color}66` }]}>
      <View style={[styles.heroPillDot, { backgroundColor: color }]} />
      <Text style={[styles.heroPillText, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  back: { color: Colors.blue, fontSize: 13, fontWeight: "700" },
  headerTitle: {
    color: Colors.gold,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },

  heroCard: {
    backgroundColor: "#161208",
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: Spacing.lg,
    gap: 10,
  },
  heroOverline: {
    color: Colors.gold,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
  },
  heroTitle: {
    color: Colors.textPrimary,
    fontSize: 28,
    fontWeight: "300",
    letterSpacing: -0.4,
    lineHeight: 36,
    writingDirection: "auto",
  },
  heroBody: {
    color: Colors.textSecondary,
    fontSize: 13,
    writingDirection: "auto",
  },
  heroPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: Spacing.sm,
  },
  heroPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  heroPillDot: { width: 6, height: 6, borderRadius: 3 },
  heroPillText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },

  planList: { gap: Spacing.sm },
  planRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
  },
  planRadio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
  },
  planTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    writingDirection: "auto",
  },
  planMeta: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
    writingDirection: "auto",
  },
  planPrice: {
    color: Colors.gold,
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.4,
  },

  invoiceCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  invoiceLabel: {
    color: Colors.gold,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.6,
    textTransform: "uppercase",
    textAlign: "center",
    writingDirection: "auto",
  },
  qrFrame: {
    alignSelf: "center",
    padding: 14,
    borderRadius: Radii.lg,
    backgroundColor: "rgba(212,175,55,0.12)",
    borderWidth: 1,
    borderColor: Colors.borderGold,
    marginTop: 4,
  },
  qrInner: {
    padding: 10,
    borderRadius: Radii.md,
    backgroundColor: "#FFFFFF",
  },
  invoiceExpires: {
    textAlign: "center",
    color: Colors.red,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.6,
    marginTop: 4,
  },
  dataRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  dataKey: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  dataValue: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  dataActions: { flexDirection: "row", gap: Spacing.sm, marginTop: 8 },
  copyBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: "rgba(255,255,255,0.02)",
    alignItems: "center",
  },
  copyText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  divider: { height: 1, backgroundColor: Colors.borderSubtle, marginVertical: 4 },
  verifyingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
  },
  verifyingText: { color: Colors.textSecondary, fontSize: 12, flex: 1 },

  confirmedCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.borderGold,
    padding: Spacing.lg,
    alignItems: "center",
    gap: Spacing.md,
  },
  confirmedTitle: {
    color: Colors.gold,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  confirmedBody: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    writingDirection: "auto",
  },
  confirmedKill: {
    color: Colors.red,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
  },

  legal: {
    color: Colors.textMuted,
    fontSize: 11,
    textAlign: "center",
    marginTop: Spacing.sm,
    lineHeight: 16,
    writingDirection: "auto",
  },
  methodRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radii.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  methodChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radii.pill,
    alignItems: "center",
  },
  methodChipActiveGold: { backgroundColor: "rgba(212,175,55,0.14)" },
  methodChipActiveBlue: { backgroundColor: "rgba(0,82,255,0.14)" },
  methodText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
    textAlign: "center",
  },
});
