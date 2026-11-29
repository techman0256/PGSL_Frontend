import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import { Controller } from "react-hook-form";

export default function FormDateTimePicker({ control, name, rules }) {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({ field, fieldState }) => (
          <DateTimePicker
            ampm={false}
            value={field.value ? dayjs(field.value) : null}
            onChange={(value) => field.onChange(value?.isValid() ? value.format("YYYY-MM-DDTHH:mm") : "")}
            slotProps={{
              textField: {
                fullWidth: true,
                size: "small",
                error: Boolean(fieldState.error),
                helperText: fieldState.error?.message,
                sx: {
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "8px",
                    bgcolor: "#FFF",
                    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                      borderColor: "#2563EB",
                    },
                  },
                  "& .MuiInputLabel-root.Mui-focused": { color: "#2563EB" },
                },
              },
              desktopPaper: {
                sx: {
                  border: "1px solid #D1D5DB",
                  borderRadius: "10px",
                  "& .MuiPickersDay-root.Mui-selected": {
                    bgcolor: "#2563EB !important",
                    "&:hover": { bgcolor: "#1D4ED8 !important" },
                  },
                  "& .MuiPickersDay-root:not(.Mui-selected):hover": {
                    bgcolor: "#EFF6FF",
                  },
                  "& .MuiClock-pin, & .MuiClockPointer-root": { bgcolor: "#2563EB !important" },
                  "& .MuiClockPointer-thumb": { borderColor: "#2563EB !important" },
                  "& .MuiClockNumber-root.Mui-selected": {
                    color: "#FFF !important",
                    bgcolor: "#2563EB !important",
                  },
                  "& .MuiClockNumber-root:not(.Mui-selected):hover": {
                    bgcolor: "#EFF6FF",
                  },
                },
              },
              day: {
                sx: {
                  "&.Mui-selected, &.Mui-selected:hover": {
                    bgcolor: "#2563EB !important",
                    color: "#FFF",
                    "&:hover": { bgcolor: "#1D4ED8 !important" },
                  },
                },
              },
              clockNumber: {
                sx: {
                  "&.Mui-selected": {
                    color: "#FFF !important",
                    bgcolor: "#2563EB !important",
                  },
                  "&:hover": { bgcolor: "#EFF6FF" },
                },
              },
              actionBar: {
                sx: {
                  "& .MuiButton-root": {
                    color: "#2563EB",
                    fontWeight: 700,
                    borderRadius: "8px",
                    "&:hover": { bgcolor: "#EFF6FF" },
                  },
                },
              },
            }}
          />
        )}
      />
    </LocalizationProvider>
  );
}
