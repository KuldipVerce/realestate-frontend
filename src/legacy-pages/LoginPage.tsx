import AuthForm from "../components/AuthForm";
import { useNavigate } from "react-router-dom";

export default function LoginPage() {
	const navigate = useNavigate();

	const handleLogin = () => {
		navigate("/");
	};

	return (
		<div className="max-w-md mx-auto mt-10">
			<h2 className="text-2xl font-semibold mb-4">Login</h2>
			<AuthForm type="login" onSubmit={handleLogin} />
		</div>
	);
}
