import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, registerSchema } from "@/schemas/authSchema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type AuthFormData = {
	email: string;
	password: string;
	name?: string;
};

type Props = {
	type: "login" | "register";
	onSubmit: (data: AuthFormData) => void;
};

export default function AuthForm({ type, onSubmit }: Props) {
	const schema = type === "login" ? loginSchema : registerSchema;
	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<AuthFormData>({
		resolver: zodResolver(schema),
	});

	return (
		<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
			{type === "register" && (
				<div>
					<Input placeholder="Name" {...register("name")} />
					<p className="text-red-500 text-sm">
						{errors.name?.message}
					</p>
				</div>
			)}
			<div>
				<Input placeholder="Email" {...register("email")} />
				<p className="text-red-500 text-sm">{errors.email?.message}</p>
			</div>
			<div>
				<Input
					type="password"
					placeholder="Password"
					{...register("password")}
				/>
				<p className="text-red-500 text-sm">
					{errors.password?.message}
				</p>
			</div>
			<Button type="submit" className="w-full">
				{type === "login" ? "Login" : "Register"}
			</Button>
		</form>
	);
}
