import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2, PlusCircle } from 'lucide-react';
import Modal from './Modal';

export default function RepairFormModal({
  isOpen,
  onClose,
  onSubmit,
  customers = [],
  defaultCustomerId = '',
  submitting = false,
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: { customerId: '', device: '', issue: '' },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        customerId: defaultCustomerId || customers[0]?._id || '',
        device: '',
        issue: '',
      });
    }
  }, [isOpen, defaultCustomerId, customers, reset]);

  const submitForm = async (values) => {
    await onSubmit({
      customerId: values.customerId,
      device: values.device.trim(),
      issue: values.issue.trim(),
    });
  };

  const lockCustomer = Boolean(defaultCustomerId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Repair Request"
      subtitle="Log a device intake record linked directly to a customer."
      maxWidth="max-w-lg"
    >
      {customers.length === 0 && !lockCustomer ? (
        <div className="py-6 text-center space-y-3">
          <p className="text-sm text-[#64748B]">
            No customers exist yet. Add a customer first before creating a repair request.
          </p>
          <button type="button" onClick={onClose} className="sh-btn-secondary">
            Close
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
          {!lockCustomer && (
            <div>
              <label htmlFor="repair-customer" className="sh-label">
                Customer <span className="text-[#DC2626]">*</span>
              </label>
              <select
                id="repair-customer"
                className="sh-input"
                {...register('customerId', {
                  required: 'Please select a customer.',
                })}
              >
                <option value="">Select a customer…</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} — {c.phone}
                  </option>
                ))}
              </select>
              {errors.customerId && (
                <p className="text-xs font-medium text-[#DC2626] mt-1.5">
                  {errors.customerId.message}
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="repair-device" className="sh-label">
              Device <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="repair-device"
              type="text"
              placeholder='e.g., MacBook Pro 14", Samsung Galaxy S24'
              className="sh-input"
              {...register('device', {
                required: 'Device name is required.',
                validate: (v) => v.trim().length > 0 || 'Device name cannot be empty.',
              })}
            />
            {errors.device && (
              <p className="text-xs font-medium text-[#DC2626] mt-1.5">
                {errors.device.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="repair-issue" className="sh-label">
              Reported Issue <span className="text-[#DC2626]">*</span>
            </label>
            <textarea
              id="repair-issue"
              rows={4}
              placeholder="Describe the hardware or software issue reported by the customer…"
              className="sh-input resize-none"
              {...register('issue', {
                required: 'Issue description is required.',
                validate: (v) => v.trim().length > 0 || 'Issue description cannot be empty.',
              })}
            />
            {errors.issue && (
              <p className="text-xs font-medium text-[#DC2626] mt-1.5">
                {errors.issue.message}
              </p>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button type="button" onClick={onClose} disabled={submitting} className="sh-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="sh-btn-primary">
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <PlusCircle className="w-4 h-4" />
              )}
              Create Repair
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
