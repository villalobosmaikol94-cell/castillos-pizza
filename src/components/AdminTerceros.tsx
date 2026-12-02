'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';

export interface TerceroRecord {
  id: string;
  doc_type: string;
  doc_number: string;
  first_name: string;
  second_name?: string;
  last_name?: string;
  second_last_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  neighborhood?: string;
  city?: string;
  person_type?: string;
  regime_type?: string;
}

export default function AdminTerceros() {
  const [terceros, setTerceros] = useState<TerceroRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const [docType, setDocType] = useState('13 - Cédula de Ciudadanía');
  const [docNumber, setDocNumber] = useState('');
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
  const [lastName, setLastName] = useState('');
  const [secondLastName, setSecondLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('LEBRIJA, SANTANDER');
  const [personType, setPersonType] = useState('01 - CLIENTE');
  const [regimeType, setRegimeType] = useState('05 - Régimen Ordinario');

  const loadTerceros = async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setTerceros(data as TerceroRecord[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadTerceros();
  }, []);

  const handleSaveTercero = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docNumber.trim() || !firstName.trim()) return;

    setSaving(true);
    setSavedMsg('');

    try {
      const payload = {
        doc_type: docType,
        doc_number: docNumber.trim(),
        first_name: firstName.trim().toUpperCase(),
        second_name: secondName.trim().toUpperCase() || null,
        last_name: lastName.trim().toUpperCase() || null,
        second_last_name: secondLastName.trim().toUpperCase() || null,
        email: email.trim().toLowerCase() || null,
        phone: phone.trim() || null,
        address: address.trim().toUpperCase() || null,
        neighborhood: neighborhood.trim().toUpperCase() || null,
        city: city.trim().toUpperCase() || 'LEBRIJA, SANTANDER',
        person_type: personType,
        regime_type: regimeType,
      };

      if (supabase) {
        const { error } = await supabase
          .from('customers')
          .upsert([payload], { onConflict: 'doc_number' });

        if (error) {
          alert(`Error al guardar tercero: ${error.message}`);
          return;
        }
      }

      setDocNumber('');
      setFirstName('');
      setSecondName('');
      setLastName('');
      setSecondLastName('');
      setEmail('');
      setPhone('');
      setAddress('');
      setNeighborhood('');
      setSavedMsg('Tercero guardado correctamente en el directorio.');
      setTimeout(() => setSavedMsg(''), 3000);
      await loadTerceros();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTercero = async (item: TerceroRecord) => {
    if (item.doc_number === '222222222222') {
      alert('El registro CONSUMIDOR FINAL no puede eliminarse.');
      return;
    }
    if (!confirm(`¿Eliminar a ${item.first_name} (${item.doc_number})?`)) return;

    if (supabase) {
      await supabase.from('customers').delete().eq('id', item.id);
    }
    await loadTerceros();
  };

  const filteredTerceros = terceros.filter((t) => {
    const fullName = `${t.first_name} ${t.second_name || ''} ${t.last_name || ''} ${t.second_last_name || ''}`.toLowerCase();
    const q = searchTerm.toLowerCase();
    return fullName.includes(q) || t.doc_number.toLowerCase().includes(q);
  });
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-2xs">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-gray-900">
                Ficha de Terceros (Clientes / Proveedores)
              </h2>
              <p className="text-xs text-gray-500">
                Registra clientes con Cédula o NIT para facturación electrónica
                (JICR) o POS (POSC)
              </p>
            </div>
          </div>

          {savedMsg && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-extrabold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              <span>{savedMsg}</span>
            </span>
          )}
        </div>

        <form
          onSubmit={handleSaveTercero}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              * Tipo de Id.
            </label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-bold text-gray-900"
            >
              <option>13 - Cédula de Ciudadanía</option>
              <option>31 - NIT</option>
              <option>22 - Cédula de Extranjería</option>
              <option>41 - Pasaporte</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              * NIT o C.C.
            </label>
            <input
              type="text"
              required
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              placeholder="Ej: 1099365552"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-extrabold text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              * Primer Nombre / Razón Social
            </label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Ej: MAIKOL"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-bold uppercase text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              Segundo Nombre
            </label>
            <input
              type="text"
              value={secondName}
              onChange={(e) => setSecondName(e.target.value)}
              placeholder="Ej: ENRIQUE"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs uppercase text-gray-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              Primer Apellido
            </label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Ej: VILLALOBOS"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs uppercase text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              Segundo Apellido
            </label>
            <input
              type="text"
              value={secondLastName}
              onChange={(e) => setSecondLastName(e.target.value)}
              placeholder="Ej: CARDENAS"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs uppercase text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              Correo Electrónico (Factura)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="cliente@correo.com"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              Celular / Teléfono
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="300 000 0000"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              Dirección
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="CRA 8 # 6 - 88"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs uppercase text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              Barrio
            </label>
            <input
              type="text"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="CENTRO"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs uppercase text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              Ciudad
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-bold uppercase text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase text-gray-600">
              Tipo Persona / Régimen
            </label>
            <select
              value={personType}
              onChange={(e) => setPersonType(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-bold text-gray-900"
            >
              <option>01 - CLIENTE</option>
              <option>02 - PROVEEDOR</option>
              <option>03 - MENSAJERO / DOMICILIARIO</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-2xl bg-gray-900 px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-[#FACC15] shadow-sm hover:bg-gray-800 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>{saving ? 'Guardando...' : 'Guardar Tercero'}</span>
            </button>
          </div>
        </form>
      </div>
      <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
            <Users className="h-4 w-4 text-amber-600" />
            <span>Directorio de Terceros ({terceros.length})</span>
          </h3>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre o NIT/C.C..."
              className="w-full rounded-xl border border-gray-200 py-2 pl-9 pr-3 text-xs text-gray-900"
            />
          </div>
        </div>

        {loading ? (
          <p className="py-6 text-center text-xs font-bold text-gray-400">
            Cargando directorio...
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-[11px] font-extrabold uppercase text-gray-500">
                  <th className="py-2.5 pr-3">NIT / C.C.</th>
                  <th className="py-2.5 pr-3">Nombre / Razón Social</th>
                  <th className="py-2.5 pr-3">Contacto</th>
                  <th className="py-2.5 pr-3">Dirección / Ciudad</th>
                  <th className="py-2.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTerceros.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50/80">
                    <td className="py-2.5 pr-3 font-extrabold text-gray-900">
                      {t.doc_number}
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-gray-800">
                      {[t.first_name, t.second_name, t.last_name, t.second_last_name]
                        .filter(Boolean)
                        .join(' ')}
                    </td>
                    <td className="py-2.5 pr-3 text-gray-600">
                      <div>{t.phone || '—'}</div>
                      <div className="text-[11px] text-gray-400">
                        {t.email || ''}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-gray-600">
                      {t.address || '—'} • {t.city || 'LEBRIJA'}
                    </td>
                    <td className="py-2.5 text-right">
                      {t.doc_number !== '222222222222' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTercero(t)}
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
