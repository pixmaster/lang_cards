import * as Menubar from '@radix-ui/react-menubar';

import './style.css';

const MenuItem = ({ title, subTitle, options, onValueChange, currentValue }) => (
	<Menubar.Menu>
		<Menubar.Trigger class="menubar-trigger">
			{title}
			{subTitle && <div class="menubar-trigger-subtext">({subTitle})</div>}
		</Menubar.Trigger>
		<Menubar.Portal>
			<Menubar.Content class="menubar-content">
				<Menubar.RadioGroup value={currentValue} onValueChange={onValueChange}>
					{options.map((option, index) => (
						<Menubar.RadioItem value={index} key={index} class="menubar-item">
							<Menubar.ItemIndicator class="menubar-item-indicator">✓</Menubar.ItemIndicator>
							{option}
						</Menubar.RadioItem>
					))}
				</Menubar.RadioGroup>
			</Menubar.Content>
		</Menubar.Portal>
	</Menubar.Menu>
);

export default MenuItem;
