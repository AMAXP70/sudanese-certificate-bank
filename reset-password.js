
import { supabase } from "./supabase.js";

const resetForm = document.getElementById("resetPasswordForm");
const newPasswordInput = document.getElementById("newPassword");
const confirmPasswordInput = document.getElementById("confirmNewPassword");
const resetButton = document.getElementById("resetButton");
const resetMessage = document.getElementById("resetMessage");

function showMessage(message, type = "error") {
  resetMessage.textContent = message;
  resetMessage.className = `auth-message ${type}`;
  resetMessage.hidden = false;
}

async function initializeRecovery() {
  try {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
      showMessage(
        "رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطاً جديداً."
      );
      resetButton.disabled = true;
    }
  } catch (error) {
    console.error(error);
    showMessage("تعذر التحقق من رابط الاستعادة.");
    resetButton.disabled = true;
  }
}

resetForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const password = newPasswordInput.value;
  const confirmPassword = confirmPasswordInput.value;

  resetMessage.hidden = true;

  if (password.length < 8) {
    showMessage("كلمة المرور يجب ألا تقل عن 8 أحرف.");
    return;
  }

  if (password !== confirmPassword) {
    showMessage("كلمتا المرور غير متطابقتين.");
    return;
  }

  resetButton.disabled = true;
  resetButton.textContent = "جارٍ حفظ كلمة المرور...";

  try {
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError || !sessionData.session) {
      throw new Error("انتهت صلاحية رابط الاستعادة. اطلب رابطاً جديداً.");
    }

    const { error } = await supabase.auth.updateUser({
      password
    });

    if (error) {
      throw error;
    }

    showMessage(
      "تم تغيير كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول.",
      "success"
    );

    resetForm.reset();

    await supabase.auth.signOut();

    resetButton.textContent = "تم تغيير كلمة المرور";

  } catch (error) {
    console.error("Password update error:", error);

    showMessage(
      error.message || "تعذر تغيير كلمة المرور. حاول مرة أخرى."
    );

    resetButton.disabled = false;
    resetButton.textContent = "حفظ كلمة المرور الجديدة";
  }
});

initializeRecovery();
