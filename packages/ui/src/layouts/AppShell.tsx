import React from "react";
import{Outlet} from "react-router-dom";
import Header from "../components/Header";

const AppShell: React.FC = () => {
	return (
		<div>
			<Header />
			<Outlet />
		</div>
	);
};

export default AppShell;