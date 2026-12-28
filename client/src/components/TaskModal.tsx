import { api, useApi } from "../api";
import { TASK } from "../labels";
import { useSession } from "../session";
import type { Person } from "../types";
import { Field, Form, Modal, Select } from "../ui";

function tomorrow() {
  const d = new Date(Date.now() + 86_400_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T10:00`;
}

export function TaskModal({ business, title = "", onClose, onDone }: { business?: Person; title?: string; onClose: () => void; onDone: () => void }) {
  const { user } = useSession();
  const { data: staff } = useApi<Person[]>("/crm/staff");
  const { data: businesses } = useApi<Person[]>("/crm/pipeline");
  return (
    <Modal title="Shto detyrë ose takim" onClose={onClose}>
      {staff && businesses && (
        <Form submit="Ruaj" onSubmit={async (v) => {
          await api("/crm/tasks", "POST", {
            title: v.title, type: v.type, dueAt: new Date(v.dueAt).toISOString(), assigneeId: Number(v.assigneeId),
            businessId: business?.id ?? (v.businessId ? Number(v.businessId) : null),
          });
          onDone(); onClose();
        }}>
          <Field label="Titulli" wide><input className="input" name="title" defaultValue={title} required autoFocus /></Field>
          <Field label="Lloji"><Select name="type" options={TASK} defaultValue={business ? "FOLLOW_UP" : "TASK"} /></Field>
          <Field label="Afati"><input className="input" name="dueAt" type="datetime-local" defaultValue={tomorrow()} required /></Field>
          <Field label="Personi përgjegjës"><Select name="assigneeId" defaultValue={String(user.id)} options={Object.fromEntries(staff.map((s) => [s.id, s.name]))} /></Field>
          <Field label="Biznesi">
            {business ? <input className="input" value={business.name} readOnly /> : <Select name="businessId" placeholder="Pa biznes" options={Object.fromEntries(businesses.map((b) => [b.id, b.name]))} />}
          </Field>
        </Form>
      )}
    </Modal>
  );
}
