import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "./ThemeProvider";
import { validatePinFormat } from "@/lib/auth";

const NUMERIC_KEYPAD = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
  [null, 0, "backspace"]
];

interface PINAuthProps {
  onSuccess: () => void;
}

export function PINAuth({ onSuccess }: PINAuthProps) {
  const [pin, setPin] = useState("");
  const [username, setUsername] = useState("");
  const [showUsernameInput, setShowUsernameInput] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const handlePinInput = (digit: string | number) => {
    if (pin.length < 4) {
      const newPin = pin + digit.toString();
      setPin(newPin);
      
      if (newPin.length === 4) {
        handleSubmit(newPin);
      }
    }
  };

  const handlePinDelete = () => {
    setPin(pin.slice(0, -1));
    setError("");
  };

  const handleSubmit = async (pinValue: string = pin) => {
    if (!validatePinFormat(pinValue)) {
      setError("ПИН-код должен содержать 4 цифры");
      return;
    }

    if (!showUsernameInput) {
      setShowUsernameInput(true);
      return;
    }

    if (!username.trim()) {
      setError("Введите имя пользователя");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const success = await login(username, pinValue);
      if (success) {
        onSuccess();
      } else {
        setError("Неверный ПИН-код или имя пользователя");
        setPin("");
        setUsername("");
        setShowUsernameInput(false);
      }
    } catch (error) {
      setError("Ошибка входа в систему");
      console.error("Login error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleManagerLogin = () => {
    setShowUsernameInput(true);
  };

  return (
    <div className="fixed inset-0 bg-primary-500 dark:bg-gray-900 flex items-center justify-center z-50">
      <div className="text-center text-white dark:text-gray-100 p-8 w-full max-w-md">
        <div className="mb-8">
          <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="material-icons text-4xl">local_bar</span>
          </div>
          <h1 className="text-2xl font-bold mb-2">Bar Manager</h1>
          <p className="text-primary-50 dark:text-gray-300">Управление баром</p>
        </div>

        {!showUsernameInput ? (
          <div className="mb-6">
            <p className="text-lg mb-4">Введите ПИН-код</p>
            <div className="flex justify-center mb-6">
              <InputOTP
                maxLength={4}
                value={pin}
                onChange={setPin}
              >
                <InputOTPGroup className="gap-4">
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                  <InputOTPSlot index={3} />
                </InputOTPGroup>
              </InputOTP>
            </div>
          </div>
        ) : (
          <div className="mb-6">
            <p className="text-lg mb-4">Введите имя пользователя</p>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full p-3 bg-white/10 border-2 border-white/50 rounded-lg text-white placeholder-white/70 mb-4"
              placeholder="Имя пользователя"
              autoFocus
            />
            <Button
              onClick={() => handleSubmit()}
              disabled={isLoading || !username.trim() || pin.length !== 4}
              className="w-full bg-white/20 hover:bg-white/30 text-white"
            >
              {isLoading ? "Вход..." : "Войти"}
            </Button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg">
            <p className="text-sm text-red-100">{error}</p>
          </div>
        )}

        {!showUsernameInput && (
          <>
            {/* Numeric Keypad */}
            <div className="grid grid-cols-3 gap-4 max-w-xs mx-auto mb-8">
              {NUMERIC_KEYPAD.flat().map((key, index) => (
                <Button
                  key={index}
                  variant="ghost"
                  size="lg"
                  className={`w-16 h-16 bg-white/10 rounded-full text-xl font-medium text-white hover:bg-white/20 ${
                    key === null ? "invisible" : ""
                  }`}
                  onClick={() => {
                    if (key === "backspace") {
                      handlePinDelete();
                    } else if (typeof key === "number") {
                      handlePinInput(key);
                    }
                  }}
                  disabled={key === null}
                >
                  {key === "backspace" ? (
                    <span className="material-icons">backspace</span>
                  ) : (
                    key
                  )}
                </Button>
              ))}
            </div>

            <div className="flex justify-between items-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleManagerLogin}
                className="text-white/70 hover:text-white underline"
              >
                Вход для барменеджера
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleTheme}
                className="text-white/70 hover:text-white"
              >
                <span className="material-icons">
                  {theme === "dark" ? "light_mode" : "dark_mode"}
                </span>
              </Button>
            </div>
          </>
        )}

        {showUsernameInput && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setShowUsernameInput(false);
              setUsername("");
              setPin("");
              setError("");
            }}
            className="text-white/70 hover:text-white underline"
          >
            Назад к ПИН-коду
          </Button>
        )}
      </div>
    </div>
  );
}
