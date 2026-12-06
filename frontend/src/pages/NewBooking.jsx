import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useOutletContext } from "react-router-dom";
import api from "../lib/api.js";
import { formatPrice, getDateTimeMin } from "../lib/bookingUtils.js";
import EmptyState from "../components/EmptyState.jsx";
import Skeleton from "../components/Skeleton.jsx";

const inputClass =
  "mt-2 w-full rounded-xl border border-lilac/20 bg-ink px-4 py-3 text-sm text-cream outline-none transition placeholder:text-cream/50 focus:border-saffron focus:ring-2 focus:ring-saffron/30";

export default function NewBooking() {
  const { language, copy } = useOutletContext();
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [providersLoading, setProvidersLoading] = useState(false);
  const [serviceError, setServiceError] = useState(false);
  const [providerError, setProviderError] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm({
    defaultValues: {
      serviceId: "",
      providerId: "",
      area: "",
      address: "",
      scheduledAt: "",
      notes: ""
    }
  });

  const selectedServiceId = watch("serviceId");
  const selectedService = services.find((service) => service._id === selectedServiceId);

  useEffect(() => {
    let active = true;
    setServicesLoading(true);
    setServiceError(false);

    api.get("/api/services")
      .then(({ data }) => {
        if (active) {
          setServices(Array.isArray(data?.services) ? data.services : []);
        }
      })
      .catch(() => {
        if (active) setServiceError(true);
      })
      .finally(() => {
        if (active) setServicesLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setValue("providerId", "");
    setProviders([]);
    setProviderError(false);

    if (!selectedService) {
      setProvidersLoading(false);
      return () => {
        active = false;
      };
    }

    setProvidersLoading(true);
    const params = new URLSearchParams({ category: selectedService.category });
    api.get(`/api/providers?${params.toString()}`)
      .then(({ data }) => {
        if (active) {
          setProviders(Array.isArray(data?.providers) ? data.providers : []);
        }
      })
      .catch(() => {
        if (active) setProviderError(true);
      })
      .finally(() => {
        if (active) setProvidersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedService, setValue]);

  async function onSubmit(values) {
    setSubmitError("");
    try {
      const { data } = await api.post("/api/bookings", {
        serviceId: values.serviceId,
        providerId: values.providerId,
        area: values.area.trim(),
        address: values.address.trim(),
        scheduledAt: new Date(values.scheduledAt).toISOString(),
        notes: values.notes.trim()
      });

      const booking = data?.booking;
      if (!booking?._id || !booking?.trackingNumber) {
        throw new Error(copy.newBooking.submitError);
      }

      navigate(`/customer/bookings/${booking._id}`, {
        state: { createdTrackingNumber: booking.trackingNumber }
      });
    } catch (error) {
      setSubmitError(error.response?.data?.message || copy.newBooking.submitError);
    }
  }

  function fieldError(error, fallback) {
    return error?.message || fallback;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-saffron">{copy.newBooking.eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-cream sm:text-4xl">{copy.newBooking.title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-cream/70">{copy.newBooking.description}</p>
      </header>

      {serviceError ? (
        <div className="mb-5 rounded-2xl border border-terracotta/40 bg-terracotta/10 p-4 text-sm text-cream" role="alert">
          {copy.newBooking.serviceLoadError}
        </div>
      ) : null}
      {submitError ? (
        <div className="mb-5 rounded-2xl border border-terracotta/40 bg-terracotta/10 p-4 text-sm text-cream" role="alert">
          {submitError}
        </div>
      ) : null}

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-7 rounded-3xl border border-lilac/20 bg-inkSoft p-5 shadow-2xl shadow-black/20 sm:p-8"
      >
        <div>
          <label htmlFor="booking-service" className="text-sm font-bold text-cream">{copy.newBooking.service}</label>
          {servicesLoading ? (
            <Skeleton className="mt-2 h-12 w-full" />
          ) : services.length === 0 ? (
            <EmptyState
              className="mt-3 px-4 py-6"
              title={copy.newBooking.noServicesTitle}
              description={copy.newBooking.noServicesDescription}
            />
          ) : (
            <select
              id="booking-service"
              className={`${inputClass} cursor-pointer`}
              aria-invalid={Boolean(errors.serviceId)}
              {...register("serviceId", { required: copy.newBooking.errors.serviceRequired })}
            >
              <option value="">{copy.newBooking.selectService}</option>
              {services.map((service) => (
                <option key={service._id} value={service._id}>
                  {service.name} · {formatPrice(service.basePrice, language)}
                </option>
              ))}
            </select>
          )}
          {errors.serviceId ? <p className="mt-2 text-xs text-terracotta" role="alert">{errors.serviceId.message}</p> : null}
          {selectedService ? (
            <p className="mt-2 text-xs text-cream/60">
              {copy.newBooking.estimatedPrice}: {formatPrice(selectedService.basePrice, language)}
            </p>
          ) : null}
        </div>

        <fieldset>
          <legend className="text-sm font-bold text-cream">{copy.newBooking.provider}</legend>
          {!selectedService ? (
            <p className="mt-2 text-sm leading-6 text-cream/60">{copy.newBooking.selectServiceFirst}</p>
          ) : providerError ? (
            <p className="mt-3 rounded-xl border border-terracotta/40 bg-terracotta/10 p-4 text-sm" role="alert">
              {copy.newBooking.providerLoadError}
            </p>
          ) : providersLoading ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2" aria-busy="true">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          ) : providers.length > 0 ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {providers.map((provider) => (
                <label
                  key={provider.id}
                  className="flex cursor-pointer items-start gap-3 rounded-2xl border border-lilac/20 bg-ink p-4 transition has-[:checked]:border-saffron has-[:checked]:ring-2 has-[:checked]:ring-saffron/20"
                >
                  <input
                    type="radio"
                    value={provider.id}
                    className="mt-1 accent-saffron"
                    {...register("providerId", { required: copy.newBooking.errors.providerRequired })}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 font-semibold text-cream">
                      {provider.name}
                      {provider.verified ? (
                        <span className="rounded-full border border-firoza/35 bg-firoza/10 px-2 py-0.5 text-[10px] font-bold text-firoza">
                          {copy.newBooking.verified}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 block text-xs text-cream/60">{provider.area}</span>
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <EmptyState
              className="mt-3 px-4 py-6"
              title={copy.newBooking.noProvidersTitle}
              description={copy.newBooking.noProvidersDescription}
            />
          )}
          {errors.providerId ? <p className="mt-2 text-xs text-terracotta" role="alert">{errors.providerId.message}</p> : null}
        </fieldset>

        <div>
          <label htmlFor="booking-scheduled-at" className="text-sm font-bold text-cream">{copy.newBooking.schedule}</label>
          <input
            id="booking-scheduled-at"
            type="datetime-local"
            min={getDateTimeMin()}
            aria-invalid={Boolean(errors.scheduledAt)}
            className={inputClass}
            {...register("scheduledAt", {
              required: copy.newBooking.errors.scheduleRequired,
              validate: (value) => (
                Number.isFinite(new Date(value).getTime())
                && new Date(value).getTime() > Date.now()
              ) || copy.newBooking.errors.scheduleFuture
            })}
          />
          {errors.scheduledAt ? <p className="mt-2 text-xs text-terracotta" role="alert">{errors.scheduledAt.message}</p> : null}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="booking-area" className="text-sm font-bold text-cream">{copy.newBooking.area}</label>
            <input
              id="booking-area"
              type="text"
              maxLength={100}
              placeholder={copy.newBooking.areaPlaceholder}
              aria-invalid={Boolean(errors.area)}
              className={inputClass}
              {...register("area", {
                required: copy.newBooking.errors.areaRequired,
                validate: (value) => (
                  typeof value === "string" && value.trim().length > 0
                ) || copy.newBooking.errors.areaRequired
              })}
            />
            {errors.area ? <p className="mt-2 text-xs text-terracotta" role="alert">{fieldError(errors.area, copy.newBooking.errors.areaRequired)}</p> : null}
          </div>
          <div>
            <label htmlFor="booking-address" className="text-sm font-bold text-cream">{copy.newBooking.address}</label>
            <input
              id="booking-address"
              type="text"
              maxLength={1000}
              placeholder={copy.newBooking.addressPlaceholder}
              aria-invalid={Boolean(errors.address)}
              className={inputClass}
              {...register("address", {
                required: copy.newBooking.errors.addressRequired,
                validate: (value) => (
                  typeof value === "string" && value.trim().length > 0
                ) || copy.newBooking.errors.addressRequired
              })}
            />
            {errors.address ? <p className="mt-2 text-xs text-terracotta" role="alert">{fieldError(errors.address, copy.newBooking.errors.addressRequired)}</p> : null}
          </div>
        </div>

        <div>
          <label htmlFor="booking-notes" className="text-sm font-bold text-cream">{copy.newBooking.notes}</label>
          <textarea
            id="booking-notes"
            rows={4}
            maxLength={1000}
            placeholder={copy.newBooking.notesPlaceholder}
            className={`${inputClass} resize-y`}
            {...register("notes")}
          />
        </div>

        <button
          type="submit"
          disabled={
            isSubmitting
            || servicesLoading
            || serviceError
            || services.length === 0
            || providersLoading
            || providerError
            || Boolean(selectedService && providers.length === 0)
          }
          className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-saffron px-6 py-3 text-sm font-bold text-ink transition hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-saffron disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {isSubmitting ? copy.newBooking.submitting : copy.newBooking.submit}
        </button>
      </form>
    </div>
  );
}
