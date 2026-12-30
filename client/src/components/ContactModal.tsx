import { api } from "../api";
import type { Contact } from "../types";
import { Field, Form, Modal } from "../ui";

/** Shton kontakt të ri te `path`, ose ndryshon atë që jepet te `contact`. */
export function ContactModal({ path, contact: c, onClose, onDone }: { path: string; contact?: Contact; onClose: () => void; onDone: () => Promise<void> }) {
  return (
    <Modal title={c ? "Ndrysho kontaktin" : "Shto kontakt"} onClose={onClose}>
      <Form submit={c ? "Ruaj ndryshimet" : "Ruaj kontaktin"} onSubmit={async (v) => { await api(c ? `${path}/${c.id}` : path, c ? "PUT" : "POST", v); onClose(); await onDone(); }}>
        <Field label="Emri"><input className="input" name="name" defaultValue={c?.name} required minLength={2} autoFocus /></Field>
        <Field label="Pozita"><input className="input" name="position" defaultValue={c?.position} /></Field>
        <Field label="Telefoni"><input className="input" name="phone" type="tel" defaultValue={c?.phone} /></Field>
        <Field label="Email"><input className="input" name="email" type="email" defaultValue={c?.email} /></Field>
      </Form>
    </Modal>
  );
}
