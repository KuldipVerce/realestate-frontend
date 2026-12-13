import AuthForm from "../components/AuthForm";
import { useNavigate } from "react-router-dom";

const RegisterPage = () => {
	const navigate = useNavigate();

	const handleRegister = () => {
		navigate("/login");
	};

	return (
		<div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
			<div className="w-full max-w-md rounded-xl border bg-white p-6 shadow-xl">
				<h2 className="mb-4 text-center text-2xl font-bold">Register</h2>
				<AuthForm type="register" onSubmit={handleRegister} />
			</div>
		</div>
	);
};

export default RegisterPage;
