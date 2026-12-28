export type TurnstileVerificationResult = {
  success: boolean;
  action?: string;
};

export type SubmitTicketActionResult =
  | {
      success: true;
      ticketNumber: string;
      error?: undefined;
      captchaError?: undefined;
    }
  | {
      success?: false;
      error: string;
      captchaError?: boolean;
      ticketNumber?: undefined;
    };
