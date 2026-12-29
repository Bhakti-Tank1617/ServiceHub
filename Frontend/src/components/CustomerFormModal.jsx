import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2, UserPlus, Save } from 'lucide-react';
import Modal from './Modal';
import { EMAIL_REGEX, INDIAN_PHONE_REGEX } from '../utils/constants';

export default function CustomerFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialCustomer = null,
  submitting = false,
}) {
  const isEditing = Boolean(initialCustomer);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: { name: '', phone: '', email: '' },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        name: initialCustomer?.name || '',
        phone: initialCustomer?.phone || '',
        email: initialCustomer?.email || '',
      });
    }
  }, [isOpen, initialCustomer, reset]);

  const submitForm = async (values) => {
    await onSubmit({
      name: values.name.trim(),
      phone: values.phone.trim(),
      email: values.email.trim(),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Customer' : 'Add New Customer'}
      subtitle={
        isEditing
          ? 'Update contact information saved in ServiceHub.'
          : 'Create a customer profile before logging repair requests.'
      }
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="customer-name" className="sh-label">
            Full Name <span className="text-[#DC2626]">*</span>
          </label>
          <input
            id="customer-name"
            type="text"
            placeholder="e.g., Aarav Mehta"
            className="sh-input"
            {...register('name', {
              required: 'Customer name is required.',
              validate: (v) => v.trim().length > 0 || 'Customer name cannot be empty.',
            })}
          />
          {errors.name && (
            <p className="text-xs font-medium text-[#DC2626] mt-1.5">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="customer-phone" className="sh-label">
            Mobile Number (10-digit Indian) <span className="text-[#DC2626]">*</span>
          </label>
          <input
            id="customer-phone"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder="9876543210"
            className="sh-input"
            {...register('phone', {
              required: 'Phone number is required.',
              pattern: {
                value: INDIAN_PHONE_REGEX,
                message: 'Enter a valid 10-digit mobile number starting with 6–9.',
              },
            })}
          />
          {errors.phone && (
            <p className="text-xs font-medium text-[#DC2626] mt-1.5">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="customer-email" className="sh-label">
            Email Address <span className="text-[#64748B] font-normal">(optional)</span>
          </label>
          <input
            id="customer-email"
            type="email"
            placeholder="name@example.com"
            className="sh-input"
            {...register('email', {
              validate: (v) => {
                const trimmed = (v || '').trim();
                if (!trimmed) return true;
                return EMAIL_REGEX.test(trimmed) || 'Please enter a valid email address.';
              },
            })}
          />
          {errors.email && (
            <p className="text-xs font-medium text-[#DC2626] mt-1.5">{errors.email.message}</p>
          )}
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button type="button" onClick={onClose} disabled={submitting} className="sh-btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="sh-btn-primary">
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isEditing ? (
              <Save className="w-4 h-4" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            {isEditing ? 'Save Changes' : 'Add Customer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
