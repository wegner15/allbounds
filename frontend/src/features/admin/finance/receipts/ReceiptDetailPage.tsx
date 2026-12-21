import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, X } from 'lucide-react';
import { financeApi } from '../../../../lib/api/finance';
import type { PaymentReceipt, CompanyFinanceSettings } from '../../../../lib/types/finance';
import { ReceiptDocumentView } from './ReceiptDocumentView';
import { SendEmailModal } from '../components/SendEmailModal';

export const ReceiptDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [settings, setSettings] = useState<CompanyFinanceSettings | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState<boolean>(false);
  const [isEditDateModalOpen, setIsEditDateModalOpen] = useState<boolean>(false);
  const [editDateValue, setEditDateValue] = useState<string>('');
  const [savingDate, setSavingDate] = useState<boolean>(false);
  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    async function loadReceipt() {
      if (!id) return;
      try {
        setLoading(true);
        const [rec, compSettings] = await Promise.all([
          financeApi.getReceipt(parseInt(id, 10)),
          financeApi.getSettings()
        ]);

        const client = rec.received_from || {};
        const hasIdentity = client.company_name || client.company || client.full_name || client.name;
        if (!hasIdentity && rec.invoice_id) {
          try {
            const inv = await financeApi.getInvoice(rec.invoice_id);
            if (inv?.client_details) {
              const c = inv.client_details;
              rec.received_from = {
                ...c,
                ...client,
                name: c.full_name || c.contact_person || (c as any).name || client.name || '',
                full_name: c.full_name || client.full_name || '',
                company: c.company_name || (c as any).company || client.company || '',
                company_name: c.company_name || client.company_name || '',
                contact_person: c.contact_person || client.contact_person || '',
                email: client.email || c.email || '',
                phone: client.phone || client.telephone || c.telephone || (c as any).phone || '',
                telephone: client.telephone || client.phone || c.telephone || '',
                country: client.country || c.country || '',
                address: client.address || c.address || '',
              };
            }
          } catch {
            // fallback gracefully
          }
        }

        setReceipt(rec);
        setSettings(compSettings);
      } catch (err: any) {
        setError(err?.response?.data?.detail || err?.message || 'Failed to load receipt');
      } finally {
        setLoading(false);
      }
    }
    loadReceipt();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (error || !receipt) {
    return (
      <div className="max-w-4xl mx-auto my-12 p-6 bg-red-50 border border-red-200 rounded-xl text-red-700 text-center">
        <h3 className="font-bold text-lg mb-2">Error Loading Receipt</h3>
        <p>{error || 'Receipt not found.'}</p>
      </div>
    );
  }

  const payerDisplayName =
    receipt.received_from?.company_name ||
    receipt.received_from?.company ||
    receipt.received_from?.full_name ||
    receipt.received_from?.name ||
    '';

  const handleOpenEditDate = () => {
    setEditDateValue(receipt.receipt_date || '');
    setDateError(null);
    setIsEditDateModalOpen(true);
  };

  const handleSaveDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDateValue) {
      setDateError('Please select a valid date.');
      return;
    }
    setSavingDate(true);
    setDateError(null);
    try {
      const updated = await financeApi.updateReceipt(receipt.id, {
        receipt_date: editDateValue,
        payment_date: `${editDateValue}T12:00:00.000Z`,
      });
      setReceipt((prev) => (prev ? { ...prev, ...updated, received_from: prev.received_from } : updated));
      setIsEditDateModalOpen(false);
    } catch (err: any) {
      setDateError(err?.response?.data?.detail || err?.message || 'Failed to update receipt date');
    } finally {
      setSavingDate(false);
    }
  };

  return (
    <>
      <ReceiptDocumentView
        receipt={receipt}
        settings={settings}
        onEditDate={handleOpenEditDate}
        onSendEmail={() => setIsEmailModalOpen(true)}
      />

      {isEditDateModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden border border-gray-100">
            <div className="bg-teal-900 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-teal-300" />
                <h3 className="font-bold text-base">Update Receipt Date</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditDateModalOpen(false)}
                className="text-teal-200 hover:text-white rounded-lg p-1 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveDate} className="p-5 space-y-4">
              {dateError && (
                <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                  {dateError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Receipt / Payment Date *
                </label>
                <input
                  type="date"
                  value={editDateValue}
                  onChange={(e) => setEditDateValue(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500"
                  required
                />
                <p className="text-[11px] text-gray-500 mt-1">
                  Updates both the receipt date and payment date on the document and reports.
                </p>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditDateModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDate}
                  className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-semibold"
                >
                  {savingDate ? 'Saving...' : 'Save Date'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isEmailModalOpen && (
        <SendEmailModal
          isOpen={isEmailModalOpen}
          onClose={() => setIsEmailModalOpen(false)}
          title={`Send Receipt #${receipt.receipt_number}`}
          defaultEmail={receipt.received_from?.email || ''}
          defaultName={payerDisplayName}
          onSend={async (data) => {
            await financeApi.sendReceiptEmail(receipt.id, data);
          }}
        />
      )}
    </>
  );
};
