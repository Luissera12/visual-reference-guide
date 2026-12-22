import { useEffect, useState } from "react";
import { Bell, Clock3, Users, Mail } from "lucide-react";
import { validatePolicyDraft } from "../wasp/alertContracts";
import {
  getAlertDesk,
  getIndicatorPolicy,
  listMembers,
  saveAlertNotice,
  saveAlertOwner,
  saveAlertRecipient,
  saveIndicatorPolicy,
  useAction,
  useQuery,
} from "../wasp/alertOperations";
import { Button } from "../client/components/ui/button";
import { Input } from "../client/components/ui/input";
import { Label } from "../client/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../client/components/ui/select";

const TYPES = [
  ["SALE_REVIEW", "Sinal de venda"],
  ["COMPLAINT", "Reclamação"],
  ["ANALYSIS_FAILED", "Falha da análise"],
  ["CHANNEL_DISCONNECTED", "Canal desconectado"],
  ["RESPONSE_OVERDUE", "Espera acima do prazo"],
  ["OPPORTUNITY_IDLE", "Oportunidade sem acompanhamento"],
  ["CONTACT_WINDOW", "Janela de 24 horas"],
  ["ATTACHMENT_FAILED", "Falha de anexo"],
  ["STAGE_SILENCE", "Tempo de silêncio na etapa"],
] as const;

export function AlertSettings({ tenantId }: { tenantId: string }) {
  const policy = useQuery(getIndicatorPolicy, { tenantId });
  const desk = useQuery(getAlertDesk, { tenantId });
  const members = useQuery(listMembers, { tenantId });
  const savePolicy = useAction(saveIndicatorPolicy);
  const saveOwner = useAction(saveAlertOwner);
  const saveNotice = useAction(saveAlertNotice);
  const saveRecipient = useAction(saveAlertRecipient);
  const [deadline, setDeadline] = useState("");
  const [idle, setIdle] = useState("");
  const [emailOn, setEmailOn] = useState(false);
  const [whatsappOn, setWhatsappOn] = useState(false);
  const [types, setTypes] = useState<string[]>([]);
  const [channel, setChannel] = useState<"EMAIL" | "WHATSAPP">("EMAIL");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const current = policy.data;
  const notice = desk.data?.notice;
  useEffect(() => {
    if (!current || ready || !desk.data) return;
    setDeadline(current.deadlineMinutes == null ? "" : String(current.deadlineMinutes));
    setIdle(current.idleMinutes == null ? "" : String(current.idleMinutes));
    setEmailOn(notice?.emailEnabled ?? false);
    setWhatsappOn(notice?.whatsappEnabled ?? false);
    setTypes(notice?.enabledTypes ?? []);
    setReady(true);
  }, [current, desk.data, notice, ready]);

  const people = (members.data ?? []).filter((member) => !member.deactivated && member.userId);

  async function run(task: () => Promise<unknown>, done: string) {
    setError(null);
    setMessage(null);
    try {
      await task();
      setMessage(done);
      await Promise.all([policy.refetch(), desk.refetch()]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível gravar.");
    }
  }

  return (
    <section className="grid gap-3" aria-label="Configuração da empresa">
      <div className="flex items-center gap-2">
        <span className="bg-primary/10 text-primary rounded-lg p-2">
          <Bell className="size-4" aria-hidden="true" />
        </span>
        <h2 className="font-display text-base font-semibold">Configuração da empresa</h2>
      </div>
      {error && <p className="text-destructive text-sm">{error}</p>}
      {message && (
        <p
          className="bg-secondary-container text-on-secondary-container rounded-lg px-3 py-2 text-sm"
          role="status"
        >
          {message}
        </p>
      )}
      <div className="grid items-start gap-4 md:grid-cols-2">
        <section className="bg-card border-border min-w-0 rounded-xl border p-4 shadow-elev-1">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Clock3 className="text-primary size-4" aria-hidden="true" />
            Prazos
          </h3>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!current) return;
              const deadlineMinutes = deadline.trim() === "" ? null : Number(deadline);
              const idleMinutes = idle.trim() === "" ? null : Number(idle);
              const draft = {
                deadlineMinutes,
                warningMinutes: deadlineMinutes == null ? null : current.warningMinutes,
                businessHoursEnabled: Boolean(deadlineMinutes && current.businessHoursEnabled),
                weekdays: deadlineMinutes && current.businessHoursEnabled ? current.weekdays : [],
                businessStartMinute:
                  deadlineMinutes && current.businessHoursEnabled
                    ? current.businessStartMinute
                    : null,
                businessEndMinute:
                  deadlineMinutes && current.businessHoursEnabled
                    ? current.businessEndMinute
                    : null,
                responseAlertsEnabled: deadlineMinutes != null,
                idleMinutes,
              };
              const problem = validatePolicyDraft(draft);
              if (problem) {
                setError(problem);
                setMessage(null);
                return;
              }
              void run(
                () =>
                  savePolicy({
                    tenantId,
                    expectedRevision: current.revision,
                    draft,
                  }),
                "Prazos gravados.",
              );
            }}
          >
            <div className="grid gap-1">
              <Label htmlFor="sla-deadline">Prazo da espera (minutos)</Label>
              <Input
                id="sla-deadline"
                inputMode="numeric"
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
                placeholder="Sem prazo"
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="idle-deadline">Oportunidade parada (minutos)</Label>
              <Input
                id="idle-deadline"
                inputMode="numeric"
                value={idle}
                onChange={(event) => setIdle(event.target.value)}
                placeholder="Sem prazo"
              />
            </div>
            <Button type="submit" size="sm" className="w-fit sm:col-span-2">
              Gravar prazos
            </Button>
          </form>
          <p className="text-muted-foreground mt-3 border-t border-border pt-3 text-xs leading-relaxed">
            Sem prazo gravado, a espera não gera alerta. O prazo só vale com o horário comercial
            gravado em Indicadores. Sem minutos de oportunidade, a parada não gera alerta. O
            silêncio por etapa é gravado em cada coluna do Funil; sem minutos na etapa, aquele
            estágio não gera alerta. Não há prazo padrão.
          </p>
        </section>
        <section className="bg-card border-border grid min-w-0 gap-2 rounded-xl border p-4 shadow-elev-1 md:row-span-2">
          <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold">
            <Users className="text-primary size-4" aria-hidden="true" />
            Responsável por tipo
          </h3>
          {TYPES.map(([type, label]) => {
            const duty = desk.data?.duties.find((item) => item.type === type);
            return (
              <div
                key={type}
                className="grid gap-2 rounded-lg bg-surface-low p-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center"
              >
                <p className="text-sm">{label}</p>
                <Select
                  value={duty?.userId ?? "NONE"}
                  onValueChange={(value) => {
                    void run(
                      () => saveOwner({ tenantId, type, userId: value === "NONE" ? null : value }),
                      "Responsável gravado.",
                    );
                  }}
                >
                  <SelectTrigger aria-label={`Responsável de ${label}`}>
                    <SelectValue placeholder="Sem responsável" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Sem responsável</SelectItem>
                    {people.map((member) => (
                      <SelectItem key={member.userId} value={member.userId ?? ""}>
                        {member.email ?? "Sem e-mail"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          })}
        </section>
        <section className="bg-card border-border min-w-0 rounded-xl border p-4 shadow-elev-1">
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void run(
                () =>
                  saveNotice({
                    tenantId,
                    emailEnabled: emailOn,
                    whatsappEnabled: whatsappOn,
                    enabledTypes: types,
                  }),
                "Canais gravados.",
              );
            }}
          >
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Mail className="text-primary size-4" aria-hidden="true" />
              Notificações · aviso externo
            </h3>
            <p className="text-muted-foreground text-xs">
              O e-mail sai pelo SMTP já configurado no servidor. O WhatsApp da Evolution não envia
              mensagens: o destino fica registrado e a entrega é bloqueada.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 rounded-lg border border-border bg-surface-low px-3 py-2 text-sm">
                <input
                  className="size-4 shrink-0 accent-primary"
                  type="checkbox"
                  checked={emailOn}
                  onChange={(event) => setEmailOn(event.target.checked)}
                />
                E-mail
              </label>
              <label className="flex items-center gap-2 rounded-lg border border-border bg-surface-low px-3 py-2 text-sm">
                <input
                  className="size-4 shrink-0 accent-primary"
                  type="checkbox"
                  checked={whatsappOn}
                  onChange={(event) => setWhatsappOn(event.target.checked)}
                />
                WhatsApp
              </label>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {TYPES.map(([type, label]) => (
                <label
                  key={type}
                  className="flex items-center gap-2 rounded-md bg-surface-low px-2.5 py-2 text-xs leading-snug has-[:checked]:bg-primary/10 has-[:checked]:text-primary"
                >
                  <input
                    className="size-4 shrink-0 accent-primary"
                    type="checkbox"
                    checked={types.includes(type)}
                    onChange={(event) => {
                      setTypes((currentTypes) =>
                        event.target.checked
                          ? [...currentTypes, type]
                          : currentTypes.filter((item) => item !== type),
                      );
                    }}
                  />
                  {label}
                </label>
              ))}
            </div>
            <Button type="submit" size="sm" className="w-fit">
              Gravar canais
            </Button>
          </form>
          <h4 className="mt-4 border-t border-border pt-4 text-sm font-semibold">Destinatários</h4>
          <form
            className="mt-3 grid gap-2 sm:grid-cols-[7rem_minmax(0,1fr)_auto]"
            onSubmit={(event) => {
              event.preventDefault();
              void run(
                () => saveRecipient({ tenantId, channel, address, active: true }),
                "Destinatário gravado.",
              );
            }}
          >
            <Select
              value={channel}
              onValueChange={(value) => setChannel(value === "WHATSAPP" ? "WHATSAPP" : "EMAIL")}
            >
              <SelectTrigger aria-label="Canal do destinatário">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EMAIL">E-mail</SelectItem>
                <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
              </SelectContent>
            </Select>
            <Input
              aria-label="Endereço do destinatário"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder={channel === "EMAIL" ? "nome@empresa.com" : "+5511999999999"}
            />
            <Button type="submit" size="sm" variant="outline">
              Adicionar
            </Button>
          </form>
          <ul className="mt-3 grid gap-2">
            {(desk.data?.recipients ?? []).map((recipient) => (
              <li
                key={recipient.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-low px-3 py-2 text-sm"
              >
                <span>
                  {recipient.channel === "EMAIL" ? "E-mail" : "WhatsApp"} · {recipient.address}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void run(
                      () =>
                        saveRecipient({
                          tenantId,
                          channel: recipient.channel === "WHATSAPP" ? "WHATSAPP" : "EMAIL",
                          address: recipient.address,
                          active: !recipient.active,
                        }),
                      recipient.active ? "Destinatário desligado." : "Destinatário ligado.",
                    );
                  }}
                >
                  {recipient.active ? "Desligar" : "Ligar"}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}
