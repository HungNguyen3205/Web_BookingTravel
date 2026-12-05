"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { submitBooking, type BookingState } from "@/app/[lang]/actions";
import { translator, type Locale } from "@/lib/i18n";
import { mergeTripNotes, PREFILL_BOOKING_EVENT, type BookingPrefill } from "@/lib/trip-planner";
import { Icon } from "./icons";

type Option = { id: string; label: string };

export function BookingForm({
  locale,
  services,
  minDate,
  initialService = "",
  initialVehicle = "4",
}: {
  locale: Locale;
  services: Option[];
  minDate: string;
  initialService?: string;
  initialVehicle?: string;
}) {
  const t = translator(locale);
  const [state, action, pending] = useActionState<BookingState, FormData>(submitBooking, { status: "idle" });
  const [serviceId, setServiceId] = useState(services.some((s) => s.id === initialService) ? initialService : "");
  const [vehicle, setVehicle] = useState(["4", "7", "16"].includes(initialVehicle) ? initialVehicle : "4");
  const form = useRef<HTMLFormElement>(null);
  const [plannerApplied, setPlannerApplied] = useState(false);

  useEffect(() => {
    const prefill = (event: Event) => {
      const detail = (event as CustomEvent<BookingPrefill>).detail;
      if (!detail || !form.current || !services.some((service) => service.id === detail.serviceId)) return;
      setServiceId(detail.serviceId);
      setVehicle(detail.vehicle);
      const values = { date: detail.date, guests: String(detail.guests), destination: detail.destination, notes: detail.notes };
      for (const [name, value] of Object.entries(values)) {
        const field = form.current.elements.namedItem(name);
        if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) continue;
        // Keep contact details, pickup location and any notes the guest already entered.
        field.value = name === "notes" ? mergeTripNotes(field.value, value) : value;
      }
      setPlannerApplied(true);
    };
    window.addEventListener(PREFILL_BOOKING_EVENT, prefill);
    return () => window.removeEventListener(PREFILL_BOOKING_EVENT, prefill);
  }, [services]);

  // "Reserve" / "Request quote" buttons anywhere on the page pre-fill this form.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const button = (e.target as Element | null)?.closest<HTMLElement>("[data-book], [data-vehicle]");
      if (!button) return;
      if (button.dataset.book) setServiceId(button.dataset.book);
      if (button.dataset.vehicle) {
        setServiceId((s) => s || "private-car");
        setVehicle(button.dataset.vehicle);
      }
      document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // After a successful submit: clear the controlled selects during render, the native fields in an effect.
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.status === "success") {
      setServiceId("");
      setVehicle("4");
      setPlannerApplied(false);
    }
  }
  useEffect(() => {
    if (state.status === "success") form.current?.reset();
  }, [state]);

  const errors: Record<string, string> = {
    service: t("Please choose a service.", "Vui lòng chọn dịch vụ.", "서비스를 선택해 주세요."),
    date: t("Please choose a valid future date.", "Vui lòng chọn ngày đi hợp lệ trong tương lai.", "오늘 이후의 날짜를 선택해 주세요."),
    guests: t("Guests must be between 1 and 15.", "Số khách từ 1 đến 15.", "인원은 1~15명이어야 합니다."),
    seats: t("This vehicle does not have enough seats for your group.", "Xe này không đủ chỗ cho đoàn của bạn.", "선택한 차량의 좌석이 부족합니다."),
    pickup: t("Please enter a pickup location.", "Vui lòng nhập điểm đón.", "픽업 장소를 입력해 주세요."),
    contact: t("Please enter your name and email / WhatsApp.", "Vui lòng nhập họ tên và email / WhatsApp.", "이름과 이메일 / WhatsApp을 입력해 주세요."),
    invalid: t("Please check the form and try again.", "Vui lòng kiểm tra lại thông tin.", "입력 내용을 확인 후 다시 시도해 주세요."),
    rate: t("Too many requests — please try again in a few minutes.", "Bạn gửi quá nhiều lần, vui lòng thử lại sau ít phút.", "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요."),
    server: t("Something went wrong. Please message us on WhatsApp.", "Có lỗi xảy ra. Vui lòng nhắn WhatsApp cho chúng tôi.", "오류가 발생했습니다. WhatsApp으로 연락해 주세요."),
  };

  return (
    <form
      ref={form}
      id="booking-form"
      className="reveal"
      // Submit manually so React does not clear the fields when validation fails.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      {plannerApplied ? <p className="planner-applied wide" role="status">{t("Your trip brief is ready. Add your pickup location and contact details to request a quote.", "Đã điền mong muốn chuyến đi. Anh/chị bổ sung điểm đón và thông tin liên hệ để nhận tư vấn, báo giá nhé.", "여행 초안이 입력되었습니다. 픽업 장소와 연락처를 입력해 견적을 요청하세요.")}</p> : null}
      <label>
        {t("Service", "Dịch vụ", "서비스")}
        <select name="serviceId" required value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
          <option value="">{t("Choose service", "Chọn dịch vụ", "서비스 선택")}</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("Travel date", "Ngày đi", "여행 날짜")}
        <input name="date" type="date" min={minDate} required />
      </label>
      <label>
        {t("Pickup time", "Giờ đón", "픽업 시간")}
        <input name="time" type="time" />
      </label>
      <label>
        {t("Guests", "Số khách", "인원")}
        <input name="guests" type="number" min={1} max={15} defaultValue={2} required />
      </label>
      <label>
        {t("Vehicle", "Loại xe", "차량")}
        <select name="vehicle" value={vehicle} onChange={(e) => setVehicle(e.target.value)}>
          {[4, 7, 16].map((n) => (
            <option key={n} value={n}>
              {n} {t("seats", "chỗ", "인승")}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("Pickup location", "Điểm đón", "픽업 장소")}
        <input name="pickup" required placeholder={t("Airport / Hotel", "Sân bay / Khách sạn", "공항 / 호텔")} />
      </label>
      <label>
        {t("Destination", "Điểm đến", "목적지")}
        <input name="destination" />
      </label>
      <label>
        {t("Full name", "Họ tên", "성함")}
        <input name="name" required autoComplete="name" />
      </label>
      <label>
        Email / WhatsApp
        <input name="contact" required autoComplete="email" />
      </label>
      <label>
        {t("Nationality", "Quốc tịch", "국적")}
        <input name="nationality" autoComplete="country-name" />
      </label>
      <label className="wide">
        {t("Special requests", "Yêu cầu thêm", "요청 사항")}
        <textarea name="notes" rows={2} />
      </label>
      <div className="honeypot" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button className="button glow wide" type="submit" disabled={pending}>
        {pending ? t("Sending…", "Đang gửi…", "전송 중…") : t("Request booking", "Gửi yêu cầu đặt dịch vụ", "예약 요청하기")} <Icon name="arrow" />
      </button>
      <p
        id="booking-result"
        className={`wide${state.status === "success" ? " ok" : state.status === "error" ? " err" : ""}`}
        role="status"
      >
        {state.status === "success" &&
          `${t("✦ Request received. Your reference: ", "✦ Đã nhận yêu cầu. Mã booking: ", "✦ 요청이 접수되었습니다. 예약 번호: ")}${state.reference}`}
        {state.status === "error" && errors[state.error]}
      </p>
    </form>
  );
}
